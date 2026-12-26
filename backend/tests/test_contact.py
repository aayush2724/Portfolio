from types import SimpleNamespace

from starlette.requests import Request

from app.api.v1.public import contact


def test_contact_message_sends_email_and_sets_reply_to(monkeypatch):
    settings = SimpleNamespace(
        trusted_proxy_hops=0,
        contact_configured=True,
        contact_smtp_user="sender@gmail.com",
        contact_smtp_password="app-password",
        contact_to_email="aayush2615@gmail.com",
    )
    monkeypatch.setattr(contact, "get_settings", lambda: settings)
    sent = []

    class SMTP:
        def __init__(self, host, port, timeout):
            assert (host, port, timeout) == ("smtp.gmail.com", 587, 10)

        def __enter__(self):
            return self

        def __exit__(self, *_):
            return False

        def starttls(self):
            pass

        def login(self, user, password):
            assert (user, password) == ("sender@gmail.com", "app-password")

        def send_message(self, message):
            sent.append(message)

    monkeypatch.setattr(contact.smtplib, "SMTP", SMTP)
    contact._requests.clear()
    request = Request({"type": "http", "headers": [], "client": ("127.0.0.1", 1234)})

    contact.send_contact(contact.ContactMessage(name="Visitor", email="visitor@example.com", message="Hello"), request)

    assert len(sent) == 1
    assert sent[0]["To"] == "aayush2615@gmail.com"
    assert sent[0]["Reply-To"] == "visitor@example.com"
    assert "Hello" in sent[0].get_content()
