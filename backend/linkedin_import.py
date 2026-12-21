"""Parse a LinkedIn data export ZIP ("Get a copy of your data") into a profile dict.

Only the CSV files we need are read, in memory, with size limits; nothing is
extracted to disk.
"""
import csv
import io
import zipfile
from typing import Dict, List, Optional

MAX_MEMBER_BYTES = 5 * 1024 * 1024  # per CSV file

# file name (lower case, no folder) -> profile key
FILES = {
    "profile.csv": "profile",
    "positions.csv": "positions",
    "education.csv": "education",
    "skills.csv": "skills",
    "projects.csv": "projects",
    "certifications.csv": "certifications",
    "languages.csv": "languages",
    "honors.csv": "honors",
    "courses.csv": "courses",
}

# The first column we expect in each file, used to find the header row
# (some LinkedIn CSVs start with "Notes:" lines before the header).
HEADER_HINTS = {
    "profile": "First Name",
    "positions": "Company Name",
    "education": "School Name",
    "skills": "Name",
    "projects": "Title",
    "certifications": "Name",
    "languages": "Name",
    "honors": "Title",
    "courses": "Name",
}


class LinkedInImportError(ValueError):
    pass


def _read_rows(raw: bytes, header_hint: str) -> List[Dict[str, str]]:
    text = raw.decode("utf-8-sig", errors="replace")
    lines = text.splitlines()
    start = 0
    for i, line in enumerate(lines[:20]):
        if line.lstrip('"').startswith(header_hint):
            start = i
            break
    reader = csv.DictReader(io.StringIO("\n".join(lines[start:])))
    rows = []
    for row in reader:
        clean = {(k or "").strip(): (v or "").strip() for k, v in row.items() if k}
        if any(clean.values()):
            rows.append(clean)
    return rows


def _g(row: Dict[str, str], *keys: str) -> str:
    for k in keys:
        if row.get(k):
            return row[k]
    return ""


def parse_linkedin_zip(data: bytes) -> Dict:
    try:
        zf = zipfile.ZipFile(io.BytesIO(data))
    except zipfile.BadZipFile:
        raise LinkedInImportError("That file is not a ZIP. Upload the ZIP that LinkedIn emails you.")

    raw: Dict[str, List[Dict[str, str]]] = {}
    for info in zf.infolist():
        name = info.filename.replace("\\", "/").split("/")[-1].lower()
        key = FILES.get(name)
        if not key or info.is_dir():
            continue
        if info.file_size > MAX_MEMBER_BYTES:
            raise LinkedInImportError(f"{name} is unexpectedly large; is this a LinkedIn export?")
        with zf.open(info) as f:
            content = f.read(MAX_MEMBER_BYTES + 1)
        if len(content) > MAX_MEMBER_BYTES:
            raise LinkedInImportError(f"{name} is unexpectedly large; is this a LinkedIn export?")
        raw[key] = _read_rows(content, HEADER_HINTS[key])

    if not raw:
        raise LinkedInImportError(
            "No LinkedIn profile files found in this ZIP. Make sure it is the LinkedIn data export "
            "(Settings > Data privacy > Get a copy of your data)."
        )

    p = (raw.get("profile") or [{}])[0]
    profile = {
        "name": " ".join(x for x in [_g(p, "First Name"), _g(p, "Last Name")] if x),
        "headline": _g(p, "Headline"),
        "summary": _g(p, "Summary"),
        "location": _g(p, "Geo Location", "Location"),
        "positions": [
            {
                "company": _g(r, "Company Name"),
                "title": _g(r, "Title"),
                "location": _g(r, "Location"),
                "start": _g(r, "Started On"),
                "end": _g(r, "Finished On") or "Present",
                "description": _g(r, "Description"),
            }
            for r in raw.get("positions", [])
        ],
        "education": [
            {
                "school": _g(r, "School Name"),
                "degree": _g(r, "Degree Name"),
                "start": _g(r, "Start Date"),
                "end": _g(r, "End Date"),
                "notes": _g(r, "Notes"),
                "activities": _g(r, "Activities"),
            }
            for r in raw.get("education", [])
        ],
        "skills": [_g(r, "Name") for r in raw.get("skills", []) if _g(r, "Name")],
        "projects": [
            {
                "title": _g(r, "Title"),
                "description": _g(r, "Description"),
                "url": _g(r, "Url"),
                "start": _g(r, "Started On"),
                "end": _g(r, "Finished On"),
            }
            for r in raw.get("projects", [])
        ],
        "certifications": [
            {
                "name": _g(r, "Name"),
                "authority": _g(r, "Authority"),
                "date": _g(r, "Started On"),
                "url": _g(r, "Url"),
            }
            for r in raw.get("certifications", [])
        ],
        "languages": [
            {"name": _g(r, "Name"), "proficiency": _g(r, "Proficiency")}
            for r in raw.get("languages", [])
        ],
        "honors": [
            {"title": _g(r, "Title"), "description": _g(r, "Description"), "date": _g(r, "Issued On")}
            for r in raw.get("honors", [])
        ],
        "courses": [_g(r, "Name") for r in raw.get("courses", []) if _g(r, "Name")],
        "source_files": sorted(raw.keys()),
    }
    return profile


def profile_to_text(profile: Optional[Dict], max_chars: int = 8000) -> str:
    """Plain-text version of the profile for LLM prompts."""
    if not profile:
        return ""
    out: List[str] = []
    if profile.get("name"):
        out.append(f"Name: {profile['name']}")
    if profile.get("headline"):
        out.append(f"Headline: {profile['headline']}")
    if profile.get("summary"):
        out.append(f"Summary: {profile['summary']}")
    if profile.get("positions"):
        out.append("\nEXPERIENCE")
        for x in profile["positions"]:
            out.append(f"- {x.get('title')} at {x.get('company')} ({x.get('start')} - {x.get('end')})")
            if x.get("description"):
                out.append(f"  {x['description']}")
    if profile.get("projects"):
        out.append("\nPROJECTS")
        for x in profile["projects"]:
            out.append(f"- {x.get('title')}: {x.get('description', '')}")
    if profile.get("education"):
        out.append("\nEDUCATION")
        for x in profile["education"]:
            out.append(f"- {x.get('degree')} at {x.get('school')} ({x.get('start')} - {x.get('end')}) {x.get('activities', '')}".rstrip())
    if profile.get("skills"):
        out.append("\nSKILLS: " + ", ".join(profile["skills"]))
    if profile.get("certifications"):
        out.append("\nCERTIFICATIONS: " + "; ".join(f"{c.get('name')} ({c.get('authority')})" for c in profile["certifications"]))
    if profile.get("honors"):
        out.append("\nHONORS: " + "; ".join(h.get("title", "") for h in profile["honors"]))
    if profile.get("courses"):
        out.append("\nCOURSES: " + ", ".join(profile["courses"]))
    if profile.get("languages"):
        out.append("\nLANGUAGES: " + ", ".join(l.get("name", "") for l in profile["languages"]))
    return "\n".join(out)[:max_chars]
