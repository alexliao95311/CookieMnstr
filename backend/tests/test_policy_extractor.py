import pytest

from app.services.policy_extractor import extract_readable_text, hash_content, text_preview


def test_extract_readable_text_removes_scripts_and_navigation():
    html = """
    <html>
      <head><style>body { color: red; }</style></head>
      <body>
        <nav>Menu</nav>
        <main><p>We collect analytics cookies.</p></main>
        <footer>Copyright 2026</footer>
        <script>track()</script>
      </body>
    </html>
    """
    text = extract_readable_text(html)
    assert "We collect analytics cookies." in text
    assert "Menu" not in text
    assert "Copyright 2026" not in text
    assert "track()" not in text
    assert "  " not in text


def test_hash_content_is_stable_sha256():
    text = "Privacy policy text"
    assert hash_content(text) == hash_content(text)
    assert len(hash_content(text)) == 64


def test_text_preview_truncates_long_text():
    preview = text_preview("a" * 600, limit=100)
    assert preview.endswith("...")
    assert len(preview) == 103
