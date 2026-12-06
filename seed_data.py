import sys

from datetime import date
from firebase_config import get_db
from app import app


PRODUCTS = [

    # BREAD

    ("Pandesal", "Bread", 5, 150),
    ("Spanish Bread", "Bread", 10, 100),
    ("Ensaymada", "Bread", 25, 60),
    ("Cheese Bread", "Bread", 15, 80),
    ("Ube Bread", "Bread", 20, 60),
    ("Monay", "Bread", 10, 100),
    ("Pan de Coco", "Bread", 12, 80),
    ("Banana Bread", "Bread", 120, 30),
    ("Garlic Bread", "Bread", 35, 50),
    ("Milk Bread", "Bread", 85, 30),

    # PASTRIES

    ("Butter Croissant", "Pastry", 65, 50),
    ("Chocolate Croissant", "Pastry", 85, 40),
    ("Cinnamon Roll", "Pastry", 55, 50),
    ("Egg Tart", "Pastry", 35, 60),
    ("Apple Pie", "Pastry", 75, 30),
    ("Pineapple Pie", "Pastry", 45, 40),
    ("Cream Puff", "Pastry", 40, 50),
    ("Cheese Danish", "Pastry", 65, 30),

    # CAKES

    ("Chocolate Cake", "Cake", 450, 15),
    ("Ube Cake", "Cake", 480, 15),
    ("Mocha Cake", "Cake", 420, 15),
    ("Red Velvet Cake", "Cake", 550, 10),
    ("Carrot Cake", "Cake", 480, 10),
    ("Strawberry Cake", "Cake", 580, 10),

    # COOKIES

    ("Chocolate Chip Cookies", "Cookies", 25, 80),
    ("Oatmeal Cookies", "Cookies", 20, 60),
    ("Butter Cookies", "Cookies", 15, 80),

    # OTHER BAKERY PRODUCTS

    ("Chocolate Brownies", "Brownies", 35, 60),
    ("Chocolate Muffin", "Muffin", 45, 50),
    ("Glazed Donut", "Donut", 30, 60)
]


CUSTOMERS = [
    "Maria Santos",
    "Juan Cruz",
    "Ana Reyes",
    "Mark Garcia",
    "Sofia Mendoza",
    "Daniel Flores",
    "Angela Ramos",
    "Joshua Lopez",
    "Isabella Torres",
    "Miguel Bautista"
]


def main():

    if "--confirm" not in sys.argv:

        raise SystemExit(
            "Use --confirm with an empty test database."
        )

    db = get_db()

    collections = (
        "products",
        "customers",
        "orders"
    )

    if any(
        list(db.collection(k).limit(1).stream())
        for k in collections
    ):

        raise SystemExit(
            "Database is not empty; seed cancelled."
        )

    with app.test_client() as client:

        def add(collection, payload):

            response = client.post(
                "/api/" + collection,
                json=payload
            )

            if response.status_code != 201:

                raise RuntimeError(
                    f"{collection}: {response.get_json()}"
                )

            return response.get_json()["id"]

        # INSERT PRODUCTS

        products = []

        for name, category, price, stock in PRODUCTS:

            product_id = add(
                "products",
                {
                    "name": name,
                    "category": category,
                    "price": price,
                    "stock": stock,
                    "description": "Freshly baked " + name,
                    "status": "Available"
                }
            )

            products.append(product_id)

            print(f"[OK] Product: {name}")

        # INSERT CUSTOMERS

        customers = []

        for i, name in enumerate(CUSTOMERS, 1):

            customer_id = add(
                "customers",
                {
                    "name": name,
                    "email": f"demo{i}@example.com",
                    "phone": f"0900000{i:04d}",
                    "address": "Sample address, Iloilo",
                    "status": "Active"
                }
            )

            customers.append(customer_id)

            print(f"[OK] Customer: {name}")

        # INSERT ORDERS

        for i in range(15):

            status = [
                "Pending",
                "Preparing",
                "Completed"
            ][i % 3]

            add(
                "orders",
                {
                    "customer_ref": customers[i % 10],
                    "product_ref": products[i],
                    "quantity": i % 5 + 1,
                    "order_date": date.today().isoformat(),
                    "status": status,
                    "payment_status": (
                        "Paid"
                        if status == "Completed"
                        else "Unpaid"
                    )
                }
            )

            print(f"[OK] Order {i + 1}")

    print("\n======================================")
    print(" BAKEHOUSE - SAMPLE DATA")
    print("======================================")
    print("Products  : 30")
    print("Customers : 10")
    print("Orders    : 15")
    print("Total     : 55")
    print("======================================")
    print("Demo records created successfully!")


if __name__ == "__main__":
    main()