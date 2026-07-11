import pytest

from app.services.policy_fetcher import UnsafeUrlError, assert_safe_url


def test_rejects_disallowed_scheme():
    with pytest.raises(UnsafeUrlError):
        assert_safe_url("ftp://example.com/privacy")


def test_rejects_loopback_address():
    with pytest.raises(UnsafeUrlError):
        assert_safe_url("http://127.0.0.1/privacy")


def test_rejects_link_local_metadata_address():
    with pytest.raises(UnsafeUrlError):
        assert_safe_url("http://169.254.169.254/latest/meta-data/")


def test_rejects_private_network_address():
    with pytest.raises(UnsafeUrlError):
        assert_safe_url("http://10.0.0.5/privacy")


def test_allows_public_ip_literal():
    assert assert_safe_url("http://8.8.8.8/privacy") == "http://8.8.8.8/privacy"
