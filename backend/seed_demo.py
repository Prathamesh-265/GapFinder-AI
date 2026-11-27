"""Creates the demo login. Safe to run more than once."""
from database import SessionLocal, User, init_db
from security import hash_password

DEMO_EMAIL = "student@demo.com"
DEMO_PASSWORD = "demo123"


def create_demo_user():
    init_db()
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.email == DEMO_EMAIL).first():
            db.add(User(email=DEMO_EMAIL, name="Demo Student", password_hash=hash_password(DEMO_PASSWORD)))
            db.commit()
            print(f"Created demo user {DEMO_EMAIL} / {DEMO_PASSWORD}")
        else:
            print("Demo user already exists")
    finally:
        db.close()


if __name__ == "__main__":
    create_demo_user()
