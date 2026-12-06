# BakeHouse — Bakery Management System
Caramel & Vanilla responsive collapsible sidebar. Flask, HTML/CSS/JS and Firestore. Python 3.11 or 3.12 recommended.

## Setup (Windows PowerShell / PyCharm)
Create a Firebase project and Cloud Firestore database. Publish firestore.rules in the Firebase console. The Admin SDK bypasses client rules and uses IAM. Download a service account key from Project settings > Service accounts and save locally as ServiceAccountKey.json. Never commit it.

```powershell
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python init_firestore.py
python seed_data.py --confirm
python app.py
```
Seeding is optional and only works with an empty test database. If interrupted, inspect the partial records before retrying. Visit http://127.0.0.1:5000 and /api/health. Use fictional data for demonstrations.

## Model and behavior
Products (name, category, price, stock, description, status), customers (name, email, phone, address, status), orders (customer_ref, product_ref, quantity, order_date, status, payment_status, unit_price, total_amount). Orders link both other collections by document ID. Each order contains one product; create separate orders for multiple products. Orders reserve stock when created, adjust stock on edit, and release stock on cancellation or deletion. Existing orders retain their unit price when the product is unchanged. Paid orders must be marked unpaid after an actual refund before cancellation/deletion. No payment processor is included. Linked products/customers cannot be deleted. Paid revenue excludes cancelled orders. CSV and print reports included.

## API
GET/POST /api/products, /api/customers, /api/orders; GET/PUT/DELETE /api/<collection>/<id>. GET list supports q and status query parameters. GET /api/health tests database access. The UI also filters locally. Validation returns 400, missing records 404, create 201, other successful requests 200.

## Vercel
Import private GitHub repository. Set FIREBASE_SERVICE_ACCOUNT to the full service account JSON, APP_USER to your chosen username and APP_PASSWORD to a strong password. Redeploy. Browser Basic authentication protects the app; use HTTPS. Do not set a local key path on Vercel. No real customer data should be used for a classroom demo. Deployment and live database connection require your own credentials and verification.

## Submission
Private GitHub repository, invite kidlat14 as collaborator, push complete source and README, submit repository link. Do not upload .env or service account JSON. December 6 qualifies for full timeliness points; December 7 is the deadline with partial timeliness credit. Vercel is optional.

## Manual verification
Create a product and customer, create an order, verify stock and total, view and search, edit quantity and verify stock adjustment, cancel and verify restoration, delete unpaid order, test missing IDs and invalid quantities, test linked deletion, print/export reports, toggle theme and sidebar on mobile. Verify all three collections in Firestore. Live integration must be tested with your Firebase project.
