import os
import json
import threading

from pathlib import Path
from dotenv import load_dotenv

import firebase_admin
from firebase_admin import credentials, firestore


BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")

_lock = threading.Lock()
_db = None


def get_db():

    global _db

    with _lock:

        if _db is None:

            try:

                firebase_app = firebase_admin.get_app()

            except ValueError:

                raw = os.getenv(
                    "FIREBASE_SERVICE_ACCOUNT"
                )

                path = Path(
                    os.getenv(
                        "GOOGLE_APPLICATION_CREDENTIALS",
                        "ServiceAccountKey.json"
                    )
                )

                if not path.is_absolute():
                    path = BASE_DIR / path

                credential = credentials.Certificate(
                    json.loads(raw)
                    if raw
                    else str(path)
                )

                firebase_app = firebase_admin.initialize_app(
                    credential
                )

            _db = firestore.client(
                app=firebase_app
            )

        return _db