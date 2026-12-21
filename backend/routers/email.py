import logging
import os
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import RedirectResponse
from jose import JWTError, jwt
from sqlmodel import Session, select

import email_sync as es
from database import get_session
from dependencies import ALGORITHM, SECRET_KEY, get_current_user
from models import Application, EmailConnection, ProcessedEmail, TimelineEvent, User

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/email", tags=["email"])

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")


async def _connection(user_id: int, session: Session):
    result = await session.exec(select(EmailConnection).where(EmailConnection.user_id == user_id))
    return result.first()


@router.get("/status")
async def status(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    conn = await _connection(current_user.id, session)
    return {
        "configured": es.is_configured(),
        "connected": bool(conn),
        "email_address": conn.email_address if conn else None,
        "last_synced_at": conn.last_synced_at if conn else None,
    }


@router.get("/connect")
async def connect(current_user: User = Depends(get_current_user)):
    if not es.is_configured():
        raise HTTPException(status_code=400, detail="Gmail sync isn't set up on the server yet. See docs/EMAIL_SYNC_SETUP.md.")
    state = jwt.encode({"sub": str(current_user.id), "purpose": "gmail_connect",
                        "exp": datetime.utcnow() + timedelta(minutes=10)}, SECRET_KEY, algorithm=ALGORITHM)
    return {"auth_url": es.build_auth_url(state)}


@router.get("/callback")
async def callback(code: str = "", state: str = "", error: str = "", session: Session = Depends(get_session)):
    def back(result: str):
        return RedirectResponse(f"{FRONTEND_URL}/tracker?email={result}")

    if error or not code:
        return back("cancelled")
    try:
        payload = jwt.decode(state, SECRET_KEY, algorithms=[ALGORITHM])
        if payload.get("purpose") != "gmail_connect":
            raise JWTError("wrong purpose")
        user_id = int(payload["sub"])
    except (JWTError, KeyError, ValueError):
        return back("error")

    try:
        tokens = await run_in_threadpool(es.exchange_code, code)
        address = await run_in_threadpool(es.get_email_address, tokens["access_token"])
    except es.EmailSyncError as e:
        logger.warning(f"Gmail connect failed: {e}")
        return back("error")

    conn = await _connection(user_id, session)
    if not conn:
        conn = EmailConnection(user_id=user_id, refresh_token_encrypted="")
    conn.refresh_token_encrypted = es.encrypt_token(tokens["refresh_token"])
    conn.email_address = address
    session.add(conn)
    await session.commit()
    return back("connected")


@router.post("/disconnect")
async def disconnect(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    conn = await _connection(current_user.id, session)
    if conn:
        try:
            await run_in_threadpool(es.revoke, es.decrypt_token(conn.refresh_token_encrypted))
        except es.EmailSyncError:
            pass
        await session.delete(conn)
        await session.commit()
    return {"ok": True}


async def sync_user(user_id: int, session: Session) -> dict:
    """Read new job-related emails for one user and update their tracker."""
    conn = await _connection(user_id, session)
    if not conn:
        raise es.EmailSyncError("Gmail isn't connected.")

    token = await run_in_threadpool(es.access_token_from_refresh, es.decrypt_token(conn.refresh_token_encrypted))
    since = (conn.last_synced_at - timedelta(days=1)) if conn.last_synced_at else None
    ids = await run_in_threadpool(es.list_message_ids, token, since)

    done = await session.exec(select(ProcessedEmail.message_id).where(ProcessedEmail.user_id == user_id))
    seen = set(done.all())
    apps = list((await session.exec(select(Application).where(Application.user_id == user_id))).all())

    changes = []
    checked = 0
    for mid in ids:
        if mid in seen:
            continue
        checked += 1
        email = await run_in_threadpool(es.get_message, token, mid)
        info = await run_in_threadpool(es.classify_email, email)
        category = info.get("category", "other")
        record = ProcessedEmail(user_id=user_id, message_id=mid, category=category)

        if category != "other":
            app = es.find_matching_application(apps, info.get("company", ""), info.get("role", ""))
            if app is None and info.get("company"):
                # An application we didn't know about (e.g. applied on a site directly)
                app = Application(user_id=user_id, company_name=info["company"],
                                  job_role=info.get("role") or "Unknown",
                                  status=es.CATEGORY_STATUS[category], date_applied=email["date"])
                session.add(app)
                await session.commit()
                await session.refresh(app)
                apps.append(app)
                changes.append({"application_id": app.id, "company": app.company_name, "role": app.job_role,
                                "action": "added", "status": app.status, "subject": email["subject"]})
            elif app is not None:
                new = es.next_status(app.status, category)
                if new:
                    old = app.status
                    app.status = new
                    if new == "Applied":
                        app.date_applied = email["date"]
                    session.add(app)
                    changes.append({"application_id": app.id, "company": app.company_name, "role": app.job_role,
                                    "action": "updated", "from": old, "status": new, "subject": email["subject"]})
            if app is not None:
                record.application_id = app.id
                session.add(TimelineEvent(application_id=app.id, date=email["date"],
                                          title=f"Email: {category.title()}",
                                          description=(info.get("summary") or email["subject"])[:500]))
        session.add(record)
        await session.commit()

    conn.last_synced_at = datetime.now()
    session.add(conn)
    await session.commit()
    return {"checked": checked, "changes": changes, "last_synced_at": conn.last_synced_at}


@router.post("/sync")
async def sync(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    try:
        return await sync_user(current_user.id, session)
    except es.EmailSyncError as e:
        raise HTTPException(status_code=400, detail=str(e))


async def sync_all_users():
    """Background job: sync every connected account."""
    from database import get_session as _gs
    async for session in _gs():
        users = (await session.exec(select(EmailConnection.user_id))).all()
        for uid in users:
            try:
                result = await sync_user(uid, session)
                logger.info(f"Email sync user {uid}: {len(result['changes'])} changes")
            except Exception as e:
                logger.warning(f"Email sync failed for user {uid}: {e}")
