"""Gmail sync: read job-related emails (read-only) and update the tracker.

Uses Google's OAuth web flow and the Gmail REST API directly with `requests`.
Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (see docs/EMAIL_SYNC_SETUP.md).
"""
import base64
import hashlib
import json
import logging
import os
import re
from datetime import datetime, timedelta
from typing import Dict, List, Optional
from urllib.parse import urlencode

import openai
import requests
from cryptography.fernet import Fernet, InvalidToken

from prompts import CLASSIFY_JOB_EMAIL_PROMPT

logger = logging.getLogger(__name__)

GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.readonly"
AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"
REVOKE_URL = "https://oauth2.googleapis.com/revoke"
GMAIL_API = "https://gmail.googleapis.com/gmail/v1/users/me"

# Only emails that look job-related are fetched at all.
SEARCH_QUERY = (
    '(subject:(application OR applying OR applied OR interview OR assessment OR offer OR "next steps" '
    'OR "your candidacy" OR "thank you for your interest" OR internship OR position) '
    'OR "unfortunately" OR "moving forward" OR "received your application") '
    "-category:promotions -category:social"
)

# A status only moves forward: an "applied" email never undoes an interview.
STATUS_RANK = {"Saved": 0, "Started": 1, "Ready to Apply": 2, "Applied": 3, "Interview": 4, "Offered": 5, "Rejected": 5}
CATEGORY_STATUS = {"applied": "Applied", "interview": "Interview", "rejection": "Rejected", "offer": "Offered"}


class EmailSyncError(Exception):
    pass


def google_config() -> Dict[str, str]:
    return {
        "client_id": os.getenv("GOOGLE_CLIENT_ID", ""),
        "client_secret": os.getenv("GOOGLE_CLIENT_SECRET", ""),
        "redirect_uri": os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:8000/api/email/callback"),
    }


def is_configured() -> bool:
    c = google_config()
    return bool(c["client_id"] and c["client_secret"])


# ---------- token encryption ----------

def _fernet() -> Fernet:
    secret = os.getenv("EMAIL_TOKEN_KEY") or os.getenv("SECRET_KEY") or "your-secret-key-change-this-in-production"
    key = base64.urlsafe_b64encode(hashlib.sha256(("email-token:" + secret).encode()).digest())
    return Fernet(key)


def encrypt_token(token: str) -> str:
    return _fernet().encrypt(token.encode()).decode()


def decrypt_token(blob: str) -> str:
    try:
        return _fernet().decrypt(blob.encode()).decode()
    except InvalidToken:
        raise EmailSyncError("Stored Gmail token can't be read (was SECRET_KEY changed?). Please reconnect Gmail.")


# ---------- OAuth ----------

def build_auth_url(state: str) -> str:
    c = google_config()
    params = {
        "client_id": c["client_id"],
        "redirect_uri": c["redirect_uri"],
        "response_type": "code",
        "scope": f"openid email {GMAIL_SCOPE}",
        "access_type": "offline",
        "prompt": "consent",
        "include_granted_scopes": "true",
        "state": state,
    }
    return f"{AUTH_URL}?{urlencode(params)}"


def exchange_code(code: str) -> Dict:
    c = google_config()
    r = requests.post(TOKEN_URL, data={
        "code": code,
        "client_id": c["client_id"],
        "client_secret": c["client_secret"],
        "redirect_uri": c["redirect_uri"],
        "grant_type": "authorization_code",
    }, timeout=15)
    if r.status_code != 200:
        raise EmailSyncError(f"Google sign-in failed: {r.text[:200]}")
    data = r.json()
    if GMAIL_SCOPE not in data.get("scope", ""):
        raise EmailSyncError("Gmail read access wasn't granted. Please tick the Gmail permission when connecting.")
    if not data.get("refresh_token"):
        raise EmailSyncError("Google didn't return a refresh token. Remove the app at myaccount.google.com/permissions and connect again.")
    return data


def access_token_from_refresh(refresh_token: str) -> str:
    c = google_config()
    r = requests.post(TOKEN_URL, data={
        "client_id": c["client_id"],
        "client_secret": c["client_secret"],
        "refresh_token": refresh_token,
        "grant_type": "refresh_token",
    }, timeout=15)
    if r.status_code != 200:
        raise EmailSyncError("Gmail access expired or was revoked. Please reconnect Gmail.")
    return r.json()["access_token"]


def get_email_address(access_token: str) -> str:
    r = requests.get(f"{GMAIL_API}/profile", headers={"Authorization": f"Bearer {access_token}"}, timeout=15)
    return r.json().get("emailAddress", "") if r.status_code == 200 else ""


def revoke(refresh_token: str) -> None:
    try:
        requests.post(REVOKE_URL, params={"token": refresh_token}, timeout=10)
    except requests.RequestException:
        pass


# ---------- Gmail reading ----------

def list_message_ids(access_token: str, since: Optional[datetime], max_results: int = 50) -> List[str]:
    after = since or (datetime.now() - timedelta(days=30))
    q = f"{SEARCH_QUERY} after:{int(after.timestamp())}"
    r = requests.get(f"{GMAIL_API}/messages", headers={"Authorization": f"Bearer {access_token}"},
                     params={"q": q, "maxResults": max_results}, timeout=20)
    if r.status_code != 200:
        raise EmailSyncError(f"Gmail search failed ({r.status_code}).")
    return [m["id"] for m in r.json().get("messages", [])]


def _decode(data: str) -> str:
    return base64.urlsafe_b64decode(data + "=" * (-len(data) % 4)).decode("utf-8", errors="replace")


def _body_text(payload: Dict) -> str:
    """Plain-text body; falls back to stripped HTML."""
    plain, html = [], []

    def walk(part):
        mime = part.get("mimeType", "")
        data = part.get("body", {}).get("data")
        if data and mime == "text/plain":
            plain.append(_decode(data))
        elif data and mime == "text/html":
            html.append(_decode(data))
        for p in part.get("parts", []) or []:
            walk(p)

    walk(payload)
    if plain:
        return "\n".join(plain)
    text = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", "\n".join(html), flags=re.S | re.I)
    text = re.sub(r"<br\s*/?>|</p>|</div>|</li>", "\n", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    return re.sub(r"[ \t]+", " ", text)


def get_message(access_token: str, message_id: str) -> Dict:
    r = requests.get(f"{GMAIL_API}/messages/{message_id}", headers={"Authorization": f"Bearer {access_token}"},
                     params={"format": "full"}, timeout=20)
    if r.status_code != 200:
        raise EmailSyncError(f"Couldn't read a message ({r.status_code}).")
    msg = r.json()
    headers = {h["name"].lower(): h["value"] for h in msg.get("payload", {}).get("headers", [])}
    return {
        "id": message_id,
        "subject": headers.get("subject", ""),
        "sender": headers.get("from", ""),
        "date": datetime.fromtimestamp(int(msg.get("internalDate", "0")) / 1000) if msg.get("internalDate") else datetime.now(),
        "body": _body_text(msg.get("payload", {}))[:6000],
        "snippet": msg.get("snippet", ""),
    }


# ---------- classification & matching ----------

def classify_email(email: Dict) -> Dict:
    client = openai.OpenAI(api_key=os.environ.get("OPENAI_API_KEY"))
    prompt = CLASSIFY_JOB_EMAIL_PROMPT.format(sender=email["sender"], subject=email["subject"], body=email["body"][:4000])
    try:
        resp = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
            response_format={"type": "json_object"},
        )
        data = json.loads(resp.choices[0].message.content)
    except Exception as e:
        logger.error(f"Email classification failed: {e}")
        return {"category": "other", "company": "", "role": "", "summary": ""}
    if data.get("category") not in ("applied", "interview", "rejection", "offer", "other"):
        data["category"] = "other"
    return data


_SUFFIXES = re.compile(r"\b(inc|llc|ltd|limited|corp|corporation|co|company|gmbh|pvt|private|plc|technologies|technology|labs|group)\b\.?", re.I)


def norm_company(name: str) -> str:
    name = _SUFFIXES.sub("", (name or "").lower())
    return re.sub(r"[^a-z0-9]", "", name)


def find_matching_application(applications: List, company: str, role: str):
    """Best tracker entry for this company (and role, if several)."""
    target = norm_company(company)
    if not target:
        return None
    matches = []
    for app in applications:
        c = norm_company(app.company_name)
        if c and (c == target or (len(c) >= 4 and (c in target or target in c))):
            matches.append(app)
    if not matches:
        return None
    if len(matches) > 1 and role:
        role_words = set(re.findall(r"[a-z]+", role.lower()))
        matches.sort(key=lambda a: len(role_words & set(re.findall(r"[a-z]+", (a.job_role or "").lower()))), reverse=True)
    return matches[0]


def next_status(current: str, category: str) -> Optional[str]:
    new = CATEGORY_STATUS.get(category)
    if not new or new == current:
        return None
    if current == "Rejected" and new != "Offered":
        return None
    if STATUS_RANK.get(new, 0) < STATUS_RANK.get(current, 0):
        return None
    return new
