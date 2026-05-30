import pytest
from pydantic import ValidationError
from app.schemas.auth import RegisterRequest, LoginRequest

def test_register_schema_valid():
    """Test valid registration request."""
    req = RegisterRequest(
        username="testuser",
        email="test@example.com",
        password="password123"
    )
    assert req.username == "testuser"
    assert req.email == "test@example.com"
    assert req.password == "password123"

def test_register_schema_invalid_email():
    """Test invalid email format."""
    with pytest.raises(ValidationError):
        RegisterRequest(
            username="testuser",
            email="invalid-email",
            password="password123"
        )

def test_register_schema_short_password():
    """Test password length validation."""
    with pytest.raises(ValidationError):
        RegisterRequest(
            username="testuser",
            email="test@example.com",
            password="123"
        )

def test_register_schema_short_username():
    """Test username length validation."""
    with pytest.raises(ValidationError):
        RegisterRequest(
            username="a",
            email="test@example.com",
            password="password123"
        )

def test_login_schema():
    """Test login request."""
    req = LoginRequest(email="test@example.com", password="password123")
    assert req.email == "test@example.com"
    assert req.password == "password123"
