import hashlib
import re

from bs4 import BeautifulSoup

REMOVED_TAGS = ["script", "style", "nav", "noscript", "svg", "form", "footer", "header", "aside"]
WHITESPACE_RE = re.compile(r"\s+")


def extract_readable_text(html: str) -> str:
    """Strips scripts, styles, navigation, and repeated layout chrome to leave
    readable policy text with normalized whitespace."""
    soup = BeautifulSoup(html, "html.parser")

    for tag_name in REMOVED_TAGS:
        for tag in soup.find_all(tag_name):
            tag.decompose()

    text = soup.get_text(separator=" ")
    return WHITESPACE_RE.sub(" ", text).strip()


def hash_content(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def text_preview(text: str, limit: int = 500) -> str:
    if len(text) <= limit:
        return text
    return f"{text[:limit].rstrip()}..."
