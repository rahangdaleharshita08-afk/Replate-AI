from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from database import engine

from models import User, DonorProfile, FoodDonation, NGOProfile

from schemas import (
    UserCreate,
    UserResponse,
    UserLogin,
    DonorProfileCreate,
    DonorProfileResponse,
    FoodDonationCreate,
    FoodDonationResponse,
    NGOProfileCreate,
    NGOProfileResponse
)

from security import (
    hash_password,
    verify_password,
    create_access_token,
    SECRET_KEY,
    ALGORITHM
)

from jose import JWTError, jwt 

app = FastAPI(
    title="RePlate AI API",
    description="Intelligent Food Waste Prediction and Redistribution Management System",
    version="1.0.0"
)

@app.get("/")
def home():
    return {
        "message": "Welcome to RePlate AI!",
        "status": "Backend is running successfully"
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }

# User Registration API
@app.post("/api/v1/auth/register", response_model=UserResponse)
def register_user(user_data: UserCreate):

    db = Session(engine)

    try:
        # Check if email already exists
        existing_user = db.query(User).filter(
            User.email == user_data.email
        ).first()

        if existing_user:
            raise HTTPException(
                status_code=400,
                detail="Email already registered"
            )

        # Hash password
        hashed_password = hash_password(user_data.password)

        # Create new user
        new_user = User(
            full_name=user_data.full_name,
            email=user_data.email,
            hashed_password=hashed_password,
            role=user_data.role
        )

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        print(f"[DEBUG] Registered user_id={new_user.id}, role={new_user.role!r}")

        return new_user

    finally:
        db.close()

# User Login API
@app.post("/api/v1/auth/login")
def login_user(user_data: UserLogin):

    db = Session(engine)

    try:
        # Find user by email
        user = db.query(User).filter(
            User.email == user_data.email
        ).first()

        # Verify email and password
        if not user or not verify_password(
            user_data.password,
            user.hashed_password
        ):
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )

        if not user.is_active:
            raise HTTPException(
                status_code=403,
                detail="Account is inactive"
            )

        # Generate JWT token
        access_token = create_access_token({
            "sub": str(user.id),
            "role": user.role
        })

        return {
            "message": "Login successful",
            "access_token": access_token,
            "token_type": "bearer"
        }

    finally:
        db.close()

oauth2_scheme = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(oauth2_scheme)
):
    token = credentials.credentials

    credentials_exception = HTTPException(
        status_code=401,
        detail="Invalid or expired token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        sub = payload.get("sub")

        if sub is None:
            raise credentials_exception

        user_id = int(sub)

    except (JWTError, ValueError):
        raise credentials_exception

    db = Session(engine)

    try:
        user = db.query(User).filter(
            User.id == user_id
        ).first()

        if user is None or not user.is_active:
            raise credentials_exception

        print(f"[DEBUG] get_current_user resolved user_id={user.id}, role={user.role!r}")

        return user

    finally:
        db.close()

@app.get("/api/v1/auth/me", response_model=UserResponse)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user 

@app.post(
    "/api/v1/donor/profile",
    response_model=DonorProfileResponse
)
def create_donor_profile(
    profile_data: DonorProfileCreate,
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "donor":
        raise HTTPException(
            status_code=403,
            detail="Only donors can create donor profiles"
        )

    db = Session(engine)

    try:
        existing_profile = db.query(DonorProfile).filter(
            DonorProfile.user_id == current_user.id
        ).first()

        if existing_profile:
            raise HTTPException(
                status_code=400,
                detail="Donor profile already exists"
            )

        new_profile = DonorProfile(
            user_id=current_user.id,
            business_name=profile_data.business_name,
            address=profile_data.address
        )

        db.add(new_profile)
        db.commit()
        db.refresh(new_profile)

        return new_profile

    finally:
        db.close()

@app.post(
    "/api/v1/donations",
    response_model=FoodDonationResponse
)
def create_food_donation(
    donation_data: FoodDonationCreate,
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "donor":
        raise HTTPException(
            status_code=403,
            detail="Only donors can create food donations"
        )

    db = Session(engine)

    try:
        new_donation = FoodDonation(
            donor_id=current_user.id,
            food_name=donation_data.food_name,
            food_category=donation_data.food_category,
            quantity=donation_data.quantity,
            unit=donation_data.unit,
            expiry_time=donation_data.expiry_time,
            pickup_address=donation_data.pickup_address,
            description=donation_data.description
        )

        db.add(new_donation)
        db.commit()
        db.refresh(new_donation)

        return new_donation

    finally:
        db.close() 

@app.get(
    "/api/v1/donations/my",
    response_model=list[FoodDonationResponse]
)
def get_my_donations(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "donor":
        raise HTTPException(
            status_code=403,
            detail="Only donors can view their donations"
        )

    db = Session(engine)

    try:
        donations = db.query(FoodDonation).filter(
            FoodDonation.donor_id == current_user.id
        ).all()

        return donations

    finally:
        db.close()  

@app.post(
    "/api/v1/ngo/profile",
    response_model=NGOProfileResponse
)
def create_ngo_profile(
    profile_data: NGOProfileCreate,
    current_user: User = Depends(get_current_user)
):
    normalized_role = (current_user.role or "").strip().lower()
    print(f"[DEBUG] create_ngo_profile user_id={current_user.id}, role={current_user.role!r}")

    if normalized_role != "ngo":
        raise HTTPException(
            status_code=403,
            detail="Only NGOs can create NGO profiles"
        )

    db = Session(engine)

    try:
        existing_profile = db.query(NGOProfile).filter(
            NGOProfile.user_id == current_user.id
        ).first()

        if existing_profile:
            raise HTTPException(
                status_code=400,
                detail="NGO profile already exists"
            )

        new_profile = NGOProfile(
            user_id=current_user.id,
            organization_name=profile_data.organization_name,
            address=profile_data.address
        )

        db.add(new_profile)
        db.commit()
        db.refresh(new_profile)

        return new_profile

    finally:
        db.close()