from firebase_config import get_db


if __name__ == "__main__":

    db = get_db()

    for name in (
        "products",
        "customers",
        "orders"
    ):

        print(
            name,
            len(list(db.collection(name).stream()))
        )

    print("Firestore connected successfully.")