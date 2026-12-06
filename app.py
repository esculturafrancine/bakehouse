import os
import math
import re

from datetime import date, datetime, timezone
from flask import Flask, request, jsonify, render_template
from werkzeug.exceptions import HTTPException
from firebase_admin import firestore
from firebase_config import get_db

app = Flask(__name__)

SCHEMA = {
    "products": {
        "name": "text",
        "category": "text",
        "price": "positive",
        "stock": "count",
        "description": "text",
        "status": ["Available", "Inactive"]
    },
    "customers": {
        "name": "text",
        "email": "email",
        "phone": "text",
        "address": "text",
        "status": ["Active", "Inactive"]
    },
    "orders": {
        "customer_ref": "text",
        "product_ref": "text",
        "quantity": "integer",
        "order_date": "date",
        "status": [
            "Pending",
            "Preparing",
            "Completed",
            "Cancelled"
        ],
        "payment_status": ["Unpaid", "Paid"]
    }
}


class Invalid(Exception):
    pass


class Missing(Exception):
    pass


@app.errorhandler(Invalid)
def invalid(error):
    return jsonify(error=str(error)), 400


@app.errorhandler(Missing)
def missing(error):
    return jsonify(error=str(error)), 404


@app.errorhandler(Exception)
def error_handler(error):
    if isinstance(error, HTTPException):
        return jsonify(error=error.description), error.code

    app.logger.exception("Database operation failed")

    return jsonify(
        error="Database operation failed. Check server configuration."
    ), 500


def now():
    return datetime.now(timezone.utc).isoformat()


def record(snapshot):
    return {
        "id": snapshot.id,
        **snapshot.to_dict()
    }


# ==========================================
# SERVER-SIDE VALIDATION
# ==========================================

def validate(resource, data):

    if not isinstance(data, dict):
        raise Invalid("Expected JSON object.")

    output = {}

    for key, field_type in SCHEMA[resource].items():

        value = data.get(key)

        if isinstance(field_type, list):

            if value not in field_type:
                raise Invalid(f"Invalid {key}.")

        elif field_type in ("positive", "count", "integer"):

            try:
                if isinstance(value, bool):
                    raise ValueError()

                value = float(value)

                if not math.isfinite(value):
                    raise ValueError()

                if value < 0:
                    raise ValueError()

                if field_type != "count" and value == 0:
                    raise ValueError()

                if field_type in ("count", "integer"):
                    if not value.is_integer():
                        raise ValueError()

                    value = int(value)

                else:
                    value = round(value, 2)

                    if value <= 0:
                        raise ValueError()

            except (ValueError, TypeError, OverflowError):
                raise Invalid(f"Invalid {key}.")

        else:

            if (
                not isinstance(value, str)
                or not value.strip()
                or len(value) > 500
            ):
                raise Invalid(
                    f"{key} is required (maximum 500 characters)."
                )

            value = value.strip()

            if field_type == "email":
                if not re.fullmatch(
                    r"[^\s@]+@[^\s@]+\.[^\s@]+",
                    value
                ):
                    raise Invalid("Invalid email.")

            if field_type == "date":
                try:
                    date.fromisoformat(value)
                except ValueError:
                    raise Invalid("Invalid date.")

            if key.endswith("_ref"):
                if "/" in value or value in (".", ".."):
                    raise Invalid("Invalid reference.")

        output[key] = value

    if resource == "orders":
        if (
            output["status"] == "Cancelled"
            and output["payment_status"] == "Paid"
        ):
            raise Invalid(
                "Mark payment unpaid after refund before cancelling."
            )

    return output


# ==========================================
# WEBSITE
# ==========================================

@app.get("/")
def home():
    return render_template("index.html")


# ==========================================
# FIRESTORE HEALTH CHECK
# ==========================================

@app.get("/api/health")
def health():

    db = get_db()

    list(
        db.collection("products")
        .limit(1)
        .stream()
    )

    return jsonify(status="ok")


# ==========================================
# CREATE, READ, UPDATE, DELETE
# ==========================================

@app.route(
    "/api/<resource>",
    methods=["GET", "POST"]
)
@app.route(
    "/api/<resource>/<rid>",
    methods=["GET", "PUT", "DELETE"]
)
def crud(resource, rid=None):

    if resource not in SCHEMA:
        raise Missing("Unknown collection.")

    db = get_db()
    collection = db.collection(resource)

    # READ

    if request.method == "GET":

        if rid:

            snapshot = collection.document(rid).get()

            if not snapshot.exists:
                raise Missing("Record not found.")

            return jsonify(record(snapshot))

        query = request.args.get("q", "").casefold()
        status = request.args.get("status", "")

        records = [
            item
            for item in map(record, collection.stream())
            if (
                not query
                or query in str(item).casefold()
            )
            and (
                not status
                or item.get("status") == status
            )
        ]

        return jsonify(records)

    # CREATE, UPDATE AND DELETE

    ref = (
        collection.document(rid)
        if rid
        else collection.document()
    )

    method = request.method

    data = (
        validate(
            resource,
            request.get_json(silent=True)
        )
        if method != "DELETE"
        else None
    )

    @firestore.transactional
    def change(transaction):

        snapshot = ref.get(transaction=transaction)

        old = (
            snapshot.to_dict()
            if snapshot.exists
            else None
        )

        if method != "POST" and old is None:
            raise Missing("Record not found.")

        # ORDER CALCULATIONS AND INVENTORY

        if resource == "orders":

            product_ids = set()

            if old and old["status"] != "Cancelled":
                product_ids.add(old["product_ref"])

            if data:
                product_ids.add(data["product_ref"])

            products = {
                product_id: db.collection("products")
                .document(product_id)
                .get(transaction=transaction)

                for product_id in product_ids
            }

            if data:

                customer = (
                    db.collection("customers")
                    .document(data["customer_ref"])
                    .get(transaction=transaction)
                )

                product = products[data["product_ref"]]

                if not customer.exists or not product.exists:
                    raise Invalid(
                        "Customer or product does not exist."
                    )

                if data["status"] != "Cancelled" and (
                    not old
                    or old["status"] == "Cancelled"
                    or old["product_ref"] != data["product_ref"]
                    or old["customer_ref"] != data["customer_ref"]
                ):
                    if (
                        customer.to_dict()["status"] != "Active"
                        or product.to_dict()["status"] != "Available"
                    ):
                        raise Invalid(
                            "Select active customer and available product."
                        )

                data["unit_price"] = (
                    old["unit_price"]
                    if old
                    and old["product_ref"] == data["product_ref"]
                    else product.to_dict()["price"]
                )

                data["total_amount"] = round(
                    data["unit_price"] * data["quantity"],
                    2
                )

            if (
                method == "DELETE"
                and old["payment_status"] == "Paid"
            ):
                raise Invalid(
                    "Refund and mark unpaid before deleting."
                )

            # AUTOMATIC STOCK ADJUSTMENT

            for product_id, product in products.items():

                if not product.exists:
                    raise Invalid("Referenced product missing.")

                stock = product.to_dict()["stock"]

                if (
                    old
                    and old["product_ref"] == product_id
                    and old["status"] != "Cancelled"
                ):
                    stock += old["quantity"]

                if (
                    data
                    and data["product_ref"] == product_id
                    and data["status"] != "Cancelled"
                ):
                    stock -= data["quantity"]

                if stock < 0:
                    raise Invalid("Insufficient stock.")

                transaction.update(
                    product.reference,
                    {"stock": stock}
                )

        # PREVENT DELETION OF LINKED RECORDS

        elif method == "DELETE":

            field = (
                "product_ref"
                if resource == "products"
                else "customer_ref"
            )

            linked_orders = list(
                db.collection("orders")
                .where(
                    filter=firestore.FieldFilter(
                        field,
                        "==",
                        ref.id
                    )
                )
                .limit(1)
                .stream(transaction=transaction)
            )

            if linked_orders:
                raise Invalid(
                    "Record is linked to an order."
                )

        # DELETE

        if method == "DELETE":

            transaction.delete(ref)

            return {
                "message": "Deleted"
            }

        data["updated_at"] = now()

        # CREATE

        if method == "POST":

            data["created_at"] = now()

            transaction.set(ref, data)

        # UPDATE

        else:

            transaction.update(ref, data)

        return {
            "id": ref.id,
            **(old or {}),
            **data
        }

    result = change(db.transaction())

    return jsonify(result), (
        201 if method == "POST" else 200
    )


# ==========================================
# RUN APPLICATION
# ==========================================

if __name__ == "__main__":

    app.run(
        port=int(os.getenv("PORT", 5000)),
        debug=False
    )