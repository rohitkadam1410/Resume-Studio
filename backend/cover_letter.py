import json
import logging

from llm import complete_json
from prompts import COVER_LETTER_PROMPT_TEMPLATE

logger = logging.getLogger(__name__)

TONES = {
    "professional": "professional and polished",
    "enthusiastic": "enthusiastic and energetic, while staying professional",
    "concise": "direct and concise",
}


def generate_cover_letter(
    resume_text: str,
    job_description: str,
    company_name: str = "",
    job_role: str = "",
    tone: str = "professional",
    extra_instructions: str = "",
    profile_text: str = "",
) -> str:
    """Generate a cover letter grounded strictly in the resume text."""
    if not resume_text.strip() or not job_description.strip():
        raise ValueError("Resume text and job description are required")

    prompt = COVER_LETTER_PROMPT_TEMPLATE.format(
        tone=TONES.get(tone, TONES["professional"]),
        company_name=company_name or "Unknown",
        job_role=job_role or "Unknown",
        job_description=job_description[:6000],
        resume_text=resume_text[:8000],
        profile_section=(
            "CANDIDATE'S FULL LINKEDIN PROFILE (verified background; you may draw on relevant "
            f"experience here that the resume leaves out):\n{profile_text}"
            if profile_text.strip()
            else ""
        ),
        extra_instructions=(
            f"ADDITIONAL INSTRUCTIONS FROM THE CANDIDATE:\n{extra_instructions}"
            if extra_instructions.strip()
            else ""
        ),
    )

    content = complete_json(prompt, temperature=0.5)
    try:
        return json.loads(content).get("cover_letter", "").strip()
    except json.JSONDecodeError:
        logger.error("Cover letter response was not valid JSON")
        return ""
