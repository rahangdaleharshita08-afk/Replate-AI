from pydantic import BaseModel, EmailStr, Field
from typing import Literal
from datetime import datetime


class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    role: Literal["donor", "ngo", "volunteer"]


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: str
    is_active: bool

    class Config:
        from_attributes = True

# User Login Schema
class UserLogin(BaseModel):
    email: EmailStr
    password: str

class DonorProfileCreate(BaseModel):
    business_name: str = Field(min_length=2, max_length=150)
    address: str = Field(min_length=5, max_length=255)


class DonorProfileResponse(BaseModel):
    id: int
    user_id: int
    business_name: str
    address: str

    class Config:
        from_attributes = True



class FoodDonationCreate(BaseModel):
    food_name: str = Field(min_length=2, max_length=150)
    food_category: str
    quantity: float = Field(gt=0)
    unit: str
    expiry_time: datetime
    pickup_address: str
    description: str | None = None


class FoodDonationResponse(BaseModel):
    id: int
    donor_id: int
    food_name: str
    food_category: str
    quantity: float
    unit: str
    expiry_time: datetime
    pickup_address: str
    description: str | None
    status: str

    class Config:
        from_attributes = True

class NGOProfileCreate(BaseModel):
    organization_name: str = Field(
        min_length=2, max_length=150
    )
    address: str = Field(
        min_length=5, max_length=255
    )


class NGOProfileResponse(BaseModel):
    id: int
    user_id: int
    organization_name: str
    address: str

    class Config:
        from_attributes = True