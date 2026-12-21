import json
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlmodel import Session, select

from database import get_session
from dependencies import get_current_user
from linkedin_import import LinkedInImportError, parse_linkedin_zip
from models import MasterProfile, User

router = APIRouter(prefix="/api/profile", tags=["profile"])

MAX_UPLOAD_BYTES = 20 * 1024 * 1024


async def get_profile_for(user_id: int, session: Session):
    result = await session.exec(select(MasterProfile).where(MasterProfile.user_id == user_id))
    return result.first()


def _out(row: MasterProfile):
    return {"profile": json.loads(row.profile_json), "updated_at": row.updated_at, "source": row.source}


@router.get("")
async def get_profile(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    row = await get_profile_for(current_user.id, session)
    if not row:
        return {"profile": None}
    return _out(row)


@router.post("/linkedin")
async def import_linkedin(
    file: UploadFile = File(...),
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File is larger than 20 MB.")
    try:
        profile = parse_linkedin_zip(data)
    except LinkedInImportError as e:
        raise HTTPException(status_code=400, detail=str(e))

    row = await get_profile_for(current_user.id, session)
    if row:
        row.profile_json = json.dumps(profile)
        row.updated_at = datetime.now()
        row.source = "linkedin_export"
    else:
        row = MasterProfile(user_id=current_user.id, profile_json=json.dumps(profile))
    session.add(row)
    await session.commit()
    await session.refresh(row)
    return _out(row)


@router.put("")
async def update_profile(
    body: dict,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    profile = body.get("profile")
    if not isinstance(profile, dict):
        raise HTTPException(status_code=400, detail="Expected {\"profile\": {...}}")
    row = await get_profile_for(current_user.id, session)
    if not row:
        row = MasterProfile(user_id=current_user.id, profile_json="{}", source="manual")
    row.profile_json = json.dumps(profile)
    row.updated_at = datetime.now()
    session.add(row)
    await session.commit()
    await session.refresh(row)
    return _out(row)


@router.delete("")
async def delete_profile(session: Session = Depends(get_session), current_user: User = Depends(get_current_user)):
    row = await get_profile_for(current_user.id, session)
    if row:
        await session.delete(row)
        await session.commit()
    return {"ok": True}
