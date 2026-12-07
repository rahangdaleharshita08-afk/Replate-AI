from sqlalchemy import String, Integer, Boolean, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import Float, DateTime, Text
from datetime import datetime
from database import Base


# Common Users Table
class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(150), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


# Donor Profile Table
class DonorProfile(Base):
    __tablename__ = "donor_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    business_name: Mapped[str] = mapped_column(String(150))
    address: Mapped[str] = mapped_column(String(255))


# NGO Profile Table
class NGOProfile(Base):
    __tablename__ = "ngo_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    organization_name: Mapped[str] = mapped_column(String(150))
    address: Mapped[str] = mapped_column(String(255))


# Volunteer Profile Table
class VolunteerProfile(Base):
    __tablename__ = "volunteer_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    city: Mapped[str] = mapped_column(String(100))


class FoodDonation(Base):
    __tablename__ = "food_donations"

    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, index=True
    )

    donor_id: Mapped[int] = mapped_column(
        ForeignKey("users.id")
    )

    food_name: Mapped[str] = mapped_column(
        String(150)
    )

    food_category: Mapped[str] = mapped_column(
        String(100)
    )

    quantity: Mapped[float] = mapped_column(
        Float
    )

    unit: Mapped[str] = mapped_column(
        String(20)
    )

    expiry_time: Mapped[datetime] = mapped_column(
        DateTime
    )

    pickup_address: Mapped[str] = mapped_column(
        String(255)
    )

    description: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    status: Mapped[str] = mapped_column(
        String(30), default="available"
    )