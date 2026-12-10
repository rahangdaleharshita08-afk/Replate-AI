from typing import List, Literal, Optional
from pydantic import BaseModel, Field


FoodCategory = Literal[
    "cooked_meals",
    "bakery_pastry",
    "fresh_produce",
    "dairy_chilled",
    "packaged_dry",
    "beverages",
]
StorageCondition = Literal["ambient", "refrigerated", "frozen", "hot_held"]
SafetyStatus = Literal["pending", "verified_safe", "flagged_unsafe", "expired"]
PickupTaskStatus = Literal[
    "assigned",
    "en_route_to_donor",
    "collected",
    "en_route_to_ngo",
    "delivered",
]
VerificationStatus = Literal["pending", "verified", "rejected"]
WeatherCondition = Literal["clear", "rainy", "extreme_heat", "cold"]


class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2)
    email: str
    password: str = Field(min_length=8)
    role: Literal["donor", "ngo", "volunteer"]
    organizationName: Optional[str] = None
    phone: str = Field(min_length=7)
    address: str = Field(min_length=5)
    city: str = Field(min_length=2)


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    organizationName: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    vehicleType: Optional[str] = None
    volunteerAvailability: Optional[Literal["available", "busy", "offline"]] = None


class ChangePasswordRequest(BaseModel):
    currentPassword: str = Field(min_length=6)
    newPassword: str = Field(min_length=8)


class CreateDonationRequest(BaseModel):
    foodName: str = Field(min_length=3)
    category: FoodCategory
    quantityKg: float = Field(gt=0, le=5000)
    servings: int = Field(gt=0)
    preparedAt: str
    expiryDeadline: str
    storageCondition: StorageCondition
    storageTempC: float
    allergens: List[str] = Field(default_factory=list)
    pickupAddress: str = Field(min_length=5)
    city: str = Field(min_length=2)
    notes: Optional[str] = None
    imageUrl: Optional[str] = None


class ClaimDonationRequest(BaseModel):
    ngoId: str = "ngo-1"


class UpdateNgoCapacityRequest(BaseModel):
    dailyCapacityKg: float = Field(ge=10, le=10000)
    currentLoadKg: float = Field(ge=0)
    pickupWindowStart: str
    pickupWindowEnd: str


class UpdateVolunteerTaskRequest(BaseModel):
    status: PickupTaskStatus
    collectionNotes: Optional[str] = None
    deliveryNotes: Optional[str] = None
    recipientSignOff: Optional[str] = None
    proofImageUrl: Optional[str] = None


class ChecklistItemInput(BaseModel):
    id: str
    label: str
    description: str
    passed: bool


class VerifySafetyRequest(BaseModel):
    checklist: List[ChecklistItemInput]
    recordedTempC: float
    inspectorNotes: str = ""
    status: SafetyStatus
    verifierName: str


class SurplusPredictionRequest(BaseModel):
    donorCategory: str
    dayOfWeek: str
    expectedCovers: int = Field(ge=10, le=20000)
    historicalAvgSurplusKg: float = Field(ge=0, le=5000)
    isWeekendOrHoliday: bool
    weatherCondition: WeatherCondition
    specialEventActive: bool


class CreateConversationRequest(BaseModel):
    title: Optional[str] = "New Conversation"


class SendMessageRequest(BaseModel):
    prompt: str = Field(min_length=1)


class VerificationUpdateRequest(BaseModel):
    status: VerificationStatus


class ResolveComplaintRequest(BaseModel):
    resolutionNotes: str = Field(min_length=1)
