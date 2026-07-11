from app.utils.domain import InvalidDomainError, normalize_domain, validate_domain
import pytest


def test_validate_domain_accepts_simple_hostname():
    assert validate_domain("Example.com") == "example.com"


def test_validate_domain_strips_www_prefix():
    assert validate_domain("www.example.com") == "example.com"


def test_validate_domain_rejects_empty_value():
    with pytest.raises(InvalidDomainError):
        validate_domain("")


def test_validate_domain_rejects_malformed_value():
    with pytest.raises(InvalidDomainError):
        validate_domain("not a valid domain!!")


def test_normalize_domain_from_url():
    assert normalize_domain("https://www.example.com/path") == "example.com"
