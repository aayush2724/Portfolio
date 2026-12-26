"""Public coffee shop contact form."""

from __future__ import annotations

import re
import smtplib
import time
from collections import defaultdict, deque
from email.message import EmailMessage

from fastapi import APIRouter, Request
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.api.errors import ApiError
from app.assistant.clientip import client_ip
from app.config import get_settings

router = APIRouter(prefix="/contact", tags=["contact"])
_EMAIL = re.compile(r"^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$")
_requests: dict[str, deque[float]] = defaultdict(deque)


class ContactMessage(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=80)
    email: str = Field(min_length=3, max_length=254)
    message: str = Field(min_length=1, max_length=1500)
    website: str = Field(default="", max_length=200)  # honeypot

    @field_validator("name", "message")
    @classmethod
    def trim_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value

    @field_validator("email")
    @classmethod
    def valid_email(cls, value: str) -> str:
        value = value.strip()
        if not _EMAIL.fullmatch(value):
            raise ValueError("must be a valid email address")
        return value


@router.post("", status_code=204)
def send_contact(body: ContactMessage, request: Request) -> None:
    if body.website:
        return

    now = time.monotonic()
    key = client_ip(request, get_settings().trusted_proxy_hops)
    hits = _requests[key]
    while hits and now - hits[0] > 3600:
        hits.popleft()
    if len(hits) >= 5:
        raise ApiError(429, "rate_limited", "Please try again later")
    hits.append(now)

    settings = get_settings()
    if not settings.contact_configured:
        raise ApiError(503, "contact_unavailable", "Message sending is not configured yet")

    email = EmailMessage()
    email["From"] = settings.contact_smtp_user
    email["To"] = settings.contact_to_email
    email["Reply-To"] = body.email
    email["Subject"] = "Pixel Café suggestion"
    email.set_content(f"From: {body.name}\nReply email: {body.email}\n\n{body.message}")
    try:
        with smtplib.SMTP("smtp.gmail.com", 587, timeout=10) as smtp:
            smtp.starttls()
            smtp.login(settings.contact_smtp_user, settings.contact_smtp_password)
            smtp.send_message(email)
    except (OSError, smtplib.SMTPException) as exc:
        raise ApiError(503, "contact_delivery_failed", "The message could not be sent. Please try again later") from exc
