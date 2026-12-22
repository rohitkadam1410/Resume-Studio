"""Single entry point for LLM calls: Azure OpenAI when configured, otherwise OpenAI."""
import logging
import os
from urllib.parse import urlsplit

import openai

logger = logging.getLogger(__name__)

DEFAULT_AZURE_API_VERSION = "2024-10-21"


def use_azure() -> bool:
    return bool(os.getenv("AZURE_OPENAI_ENDPOINT", "").strip())


def model_name(default: str = "gpt-4o") -> str:
    """Model to request. On Azure this is the deployment name, not the model name."""
    if not use_azure():
        return default
    deployment = os.getenv("AZURE_OPENAI_DEPLOYMENT", "").strip()
    if default == "gpt-4o-mini":
        deployment = os.getenv("AZURE_OPENAI_MINI_DEPLOYMENT", "").strip() or deployment
    if not deployment:
        raise ValueError("AZURE_OPENAI_DEPLOYMENT is not set")
    return deployment


def get_client() -> openai.OpenAI:
    if not use_azure():
        return openai.OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    api_key = os.getenv("AZURE_OPENAI_API_KEY", "").strip()
    if not api_key:
        raise ValueError("AZURE_OPENAI_API_KEY is not set")
    # Accept a full "target URI" pasted from the portal; the SDK only wants the origin.
    url = urlsplit(os.environ["AZURE_OPENAI_ENDPOINT"].strip())
    if not url.scheme or not url.netloc:
        raise ValueError("AZURE_OPENAI_ENDPOINT must look like https://<resource>.openai.azure.com")
    return openai.AzureOpenAI(
        azure_endpoint=f"{url.scheme}://{url.netloc}",
        api_key=api_key,
        api_version=os.getenv("AZURE_OPENAI_API_VERSION", "").strip() or DEFAULT_AZURE_API_VERSION,
    )


def complete_json(prompt: str, temperature: float, model: str = "gpt-4o") -> str:
    """Send one prompt in JSON mode and return the raw response text."""
    client = get_client()
    request = {
        "model": model_name(model),
        "messages": [{"role": "user", "content": prompt}],
        "response_format": {"type": "json_object"},
    }
    try:
        response = client.chat.completions.create(**request, temperature=temperature)
    except openai.BadRequestError as e:
        # Reasoning models (GPT-5, o-series) only accept the default temperature.
        if "temperature" not in str(e).lower():
            raise
        logger.info("Model rejected temperature; retrying with its default")
        response = client.chat.completions.create(**request)
    return response.choices[0].message.content or ""
