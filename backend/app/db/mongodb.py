import logging
from typing import Optional
from urllib.parse import quote_plus

import certifi
from fastapi import HTTPException, status
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.database import Database
from pymongo.errors import PyMongoError

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def normalize_mongo_uri(uri: str) -> str:
    """Escape unencoded reserved characters (e.g. '@') inside URI user/password."""
    if "://" not in uri:
        return uri
    scheme, rest = uri.split("://", 1)
    if "/" in rest:
        authority, tail = rest.split("/", 1)
        suffix = f"/{tail}"
    else:
        authority, suffix = rest, ""

    if "@" not in authority:
        return uri

    creds, host = authority.rsplit("@", 1)
    if ":" not in creds:
        return uri

    username, password = creds.split(":", 1)
    needs_escape = "@" in authority[:-len(host) - 1] or any(
        ch in password for ch in "@:/?#[] +&="
    )
    if needs_escape:
        return f"{scheme}://{quote_plus(username)}:{quote_plus(password)}@{host}{suffix}"
    return uri


class MongoManager:
    """Manages the MongoDB client lifecycle and database reference."""

    def __init__(self) -> None:
        self.client: Optional[MongoClient] = None
        self.db: Optional[Database] = None
        self.connection_error: Optional[str] = None

    def connect(self) -> Optional[Database]:
        settings = get_settings()
        if settings.has_placeholder_password:
            self.connection_error = (
                "MONGODB_URI still contains '<db_password>'. "
                "Update backend/.env with your MongoDB Atlas password."
            )
            logger.warning(self.connection_error)
            return None

        try:
            uri = normalize_mongo_uri(settings.mongodb_uri)
            client_kwargs = {
                "serverSelectionTimeoutMS": 5000,
                "connectTimeoutMS": 5000,
            }
            if uri.startswith("mongodb+srv://"):
                client_kwargs["tlsCAFile"] = certifi.where()

            self.client = MongoClient(uri, **client_kwargs)
            self.client.admin.command("ping")
            self.db = self.client[settings.mongodb_db_name]
            self.connection_error = None
            self.ensure_indexes(self.db)
            logger.info("Connected to MongoDB database '%s'.", settings.mongodb_db_name)
            return self.db
        except (PyMongoError, ValueError) as exc:
            self.connection_error = f"MongoDB connection failed: {exc}"
            logger.error(self.connection_error)
            self.db = None
            return None

    def close(self) -> None:
        if self.client is not None:
            self.client.close()
            self.client = None
            self.db = None

    @staticmethod
    def ensure_indexes(db: Database) -> None:
        db["users"].create_index([("id", ASCENDING)], unique=True)
        db["users"].create_index([("email", ASCENDING)], unique=True)
        db["donations"].create_index([("id", ASCENDING)], unique=True)
        db["donations"].create_index([("createdAt", DESCENDING)])
        db["ngos"].create_index([("id", ASCENDING)], unique=True)
        db["claims"].create_index([("id", ASCENDING)], unique=True)
        db["distributions"].create_index([("id", ASCENDING)], unique=True)
        db["volunteer_tasks"].create_index([("id", ASCENDING)], unique=True)
        db["safety_records"].create_index([("donationId", ASCENDING)], unique=True)
        db["conversations"].create_index([("id", ASCENDING)], unique=True)
        db["notifications"].create_index([("id", ASCENDING)], unique=True)
        db["complaints"].create_index([("id", ASCENDING)], unique=True)
        db["audit_logs"].create_index([("timestamp", DESCENDING)])


mongo_manager = MongoManager()


def get_db() -> Database:
    """FastAPI dependency returning an active MongoDB Database instance."""
    if mongo_manager.db is None:
        mongo_manager.connect()
    if mongo_manager.db is None:
        detail = mongo_manager.connection_error or "Database connection unavailable."
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=detail,
        )
    return mongo_manager.db
