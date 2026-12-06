
# BakeHouse — Bakery Management System

## Project Description

BakeHouse is a web-based Bakery Management System developed using Python Flask, Firebase Cloud Firestore, HTML, CSS, and JavaScript.

The system provides a centralized platform for managing bakery products, customer information, inventory, orders, payment status, and sales reports.

It features a modern Caramel & Vanilla interface with responsive layouts, interactive collapsible sidebar navigation, and light and dark modes.

## Live Website

**Vercel Deployment:**

https://bakehouse-murex.vercel.app/

**Firestore Health Check:**

https://bakehouse-murex.vercel.app/api/health

## Technologies Used

- Python 3.11 or 3.12
- Python Flask
- HTML5
- CSS3
- JavaScript
- Firebase Cloud Firestore
- Firebase Admin SDK
- Python-dotenv
- PyCharm
- GitHub
- Vercel

## System Features

- Interactive bakery management dashboard
- Caramel & Vanilla interface
- Responsive collapsible sidebar
- Light and dark mode
- Bakery product management
- Customer information management
- Order management
- Inventory monitoring
- Payment status tracking
- Full Create, Read, Update, and Delete operations
- Search and status filtering
- Individual record viewing
- Pre-filled edit forms
- Delete confirmation
- Automatic order price calculation
- Automatic inventory adjustment
- Frontend and backend validation
- Success and error notifications
- Printable sales reports
- CSV export
- Firebase Cloud Firestore integration

## Database Collections

### 1. Products

- name
- category
- price
- stock
- description
- status
- created_at
- updated_at

### 2. Customers

- name
- email
- phone
- address
- status
- created_at
- updated_at

### 3. Orders

- customer_ref
- product_ref
- quantity
- order_date
- status
- payment_status
- unit_price
- total_amount
- created_at
- updated_at

## Database Relationships

Products and Customers are connected to Orders through
Firestore document IDs.

Each order references one customer and one bakery product.

Multiple products can be purchased by creating separate
order records.

## System Functionality

- Automatically calculates the total order amount.
- Automatically deducts stock when orders are created.
- Adjusts inventory when orders are updated.
- Restores reserved stock when orders are cancelled.
- Restores stock when eligible orders are deleted.
- Prevents orders with insufficient stock.
- Prevents deletion of linked products and customers.
- Preserves existing order prices when the product
  remains unchanged.
- Tracks paid and unpaid orders.
- Excludes cancelled orders from paid revenue.

Paid orders must be refunded and marked unpaid before
cancellation or deletion.

The system does not include an actual payment processor.

## Project Structure

```text
BakeHouse/
├── app.py
├── firebase_config.py
├── init_firestore.py
├── seed_data.py
├── requirements.txt
├── vercel.json
├── firestore.rules
├── .env.example
├── .gitignore
├── README.md
├── templates/
│   └── index.html
└── static/
    ├── css/
    │   └── style.css
    └── js/
        └── app.js
```

## Local Installation

Open the project in PyCharm and install the dependencies.

```powershell
python -m pip install -r requirements.txt
```

## Firebase Configuration

1. Create a Firebase project.
2. Create a Cloud Firestore database.
3. Open Firebase Project Settings.
4. Select Service Accounts.
5. Generate a new private key.
6. Save the downloaded JSON file as ServiceAccountKey.json.
7. Place the file inside the local project folder.
8. Publish the provided firestore.rules.

Create the environment configuration:

```powershell
Copy-Item .env.example .env
```

Environment variables:

```env
GOOGLE_APPLICATION_CREDENTIALS=ServiceAccountKey.json
PORT=5000
```

## Initialize Firestore

```powershell
python init_firestore.py
```

This command verifies the Firebase connection and displays
the record counts of the three database collections.

## Sample Database Records

The optional seed script provides 55 fictional records:

| Collection | Records |
|------------|---------|
| Products   | 30      |
| Customers  | 10      |
| Orders     | 15      |
| Total      | 55      |

Run the following command:

```powershell
python seed_data.py --confirm
```

The seed script requires an empty test database.

If interrupted, inspect the partially created records
before attempting to run the script again.

## Running the Application

```powershell
python app.py
```

Local website:

http://127.0.0.1:5000/

Local Firestore health check:

http://127.0.0.1:5000/api/health

## API Endpoints

| Method | Endpoint | Function |
|--------|----------|----------|
| GET | /api/health | Check database connection |
| GET | /api/products | Retrieve products |
| POST | /api/products | Create product |
| GET | /api/customers | Retrieve customers |
| POST | /api/customers | Create customer |
| GET | /api/orders | Retrieve orders |
| POST | /api/orders | Create order |
| GET | /api/{collection}/{id} | View record |
| PUT | /api/{collection}/{id} | Update record |
| DELETE | /api/{collection}/{id} | Delete record |

List endpoints support search and status query parameters.

## API Response Codes

- 200 — Successful request
- 201 — Record created successfully
- 400 — Invalid input or validation error
- 404 — Record not found
- 500 — Internal server or database error

## Vercel Deployment

Live website:

https://bakehouse-murex.vercel.app/

### Deployment Configuration

1. Upload the project to a private GitHub repository.
2. Import the repository into Vercel.
3. Open Project Settings.
4. Select Environment Variables.
5. Add FIREBASE_SERVICE_ACCOUNT.
6. Paste the complete Firebase service account JSON.
7. Save the environment variable.
8. Redeploy the application.

The finalized application does not require APP_USER
or APP_PASSWORD.

Use Vercel deployment-level access protection and
fictional demonstration records because the application
does not implement user authentication.

## Security

The following files must never be uploaded to GitHub:

- .env
- ServiceAccountKey.json

Firebase credentials are stored securely using local
environment configuration or Vercel environment variables.

The Firebase Admin SDK uses IAM permissions and bypasses
client-side Firestore security rules.

A private GitHub repository does not automatically
protect a public Vercel deployment.

## System Testing

- Verify Firebase connection.
- Create, view, update, and delete eligible records.
- Test product and customer relationships.
- Verify automatic order calculations.
- Verify automatic stock adjustments.
- Test insufficient inventory validation.
- Test search and status filtering.
- Test cancellation and stock restoration.
- Test payment status tracking.
- Test linked record deletion prevention.
- Test responsive sidebar navigation.
- Test light and dark modes.
- Test printable reports and CSV export.

## Academic Submission

- Create a private GitHub repository.
- Upload the complete source code.
- Include the README.md documentation.
- Invite kidlat14 as a repository collaborator.
- Verify all database collections and CRUD operations.
- Submit the GitHub repository link.

Submission on or before December 6, 2026 qualifies
for full timeliness points.

December 7, 2026 is the final submission deadline
with partial timeliness credit.

## Project Purpose

This project was developed as an academic requirement
for Advanced Database Management.

BakeHouse demonstrates database relationships,
CRUD operations, data validation, cloud database
integration, transaction management, responsive
web development, and cloud deployment.

## Deployment Platform

Vercel

## Database Platform

Firebase Cloud Firestore

## Project Name

BakeHouse — Bakery Management System
