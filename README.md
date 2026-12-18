# BookHaven

BookHaven is a MERN stack book shop with a searchable catalog, a persistent shopping cart, checkout and order placement, and an order history view. The frontend communicates with an Express API backed by MongoDB Atlas.

## Tech stack

- **MongoDB Atlas** — book and order data
- **Express.js** — REST API
- **React + Vite** — responsive storefront
- **Node.js** — backend runtime
- **Axios** — frontend API requests

## Project structure

```text
bookshop-mern/
├── backend/
│   ├── config/             # Backend configuration
│   ├── controllers/        # Request handlers
│   ├── middleware/         # Express middleware
│   ├── models/             # Mongoose Book and Order models
│   ├── routes/             # Order API routes
│   ├── .env.example        # MongoDB connection variable template
│   ├── seed.js             # Sample book data
│   ├── server.js           # Express app and books API
│   └── package.json
└── frontend/
    ├── public/             # Static assets
    ├── src/
    │   ├── assets/         # Frontend assets
    │   ├── App.jsx         # Catalog, cart, checkout, and order history
    │   ├── App.css         # Storefront styles
    │   ├── index.css       # Global styles
    │   └── main.jsx        # React entry point
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## Screenshots

### Book Catalog & Filtering
![BookHaven Catalog](screenshots/catalog.png)

### Shopping Cart
![Shopping Cart Drawer](screenshots/cart.png)

### Checkout & Order Confirmation
![Checkout and Confirmation](screenshots/checkout.png)

### Order History
![Order History](screenshots/orders.png)

## Setup and run

### Requirements

- Node.js and npm (the project has been run with Node.js v21)
- A MongoDB Atlas database and connection string

### 1. Configure MongoDB

Create `backend/.env` and set your Atlas connection string:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/<database>?retryWrites=true&w=majority
```

Replace the placeholders with your Atlas credentials and database. Do not commit `.env`.

### 2. Install dependencies

From the repository root, install backend and frontend dependencies:

```bash
cd backend
npm install
cd ../frontend
npm install
```

### 3. Seed sample books

From the `backend` directory:

```bash
npm run seed
```

The seed script inserts eight sample books into the database. It clears the existing books before inserting the samples.

### 4. Start the backend

From the `backend` directory:

```bash
npm run dev
```

The API listens at `http://localhost:5000`. You can also use `npm start` to run it without nodemon.

### 5. Start the frontend

In a separate terminal, from the `frontend` directory:

```bash
npm run dev
```

Vite serves the app at `http://localhost:5173`.

## API endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/books` | List books. Supports `search` to match title or author and `genre` to filter by genre. Use `genre=All` (or omit `genre`) for all genres. Example: `/api/books?search=code&genre=Tech`. |
| `POST` | `/api/books` | Create a book record. |
| `POST` | `/api/orders` | Place an order with customer name, email, shipping address, and book IDs with quantities. The server validates current stock and prices, decrements stock transactionally, and saves the confirmed order. Returns the saved order. |
| `GET` | `/api/orders` | List up to 100 recent orders, newest first. |

Example `POST /api/orders` body:

```json
{
  "customerName": "A Reader",
  "customerEmail": "reader@example.com",
  "shippingAddress": "123 Book Lane, Example City",
  "items": [
    {
      "bookId": "65f000000000000000000001",
      "quantity": 1
    }
  ]
}
```

The server uses MongoDB transaction support for order creation and stock changes. Use an Atlas replica set deployment for transactions.

## Storefront features

- Search books by title or author and filter by genre.
- View book covers, descriptions, prices, and stock counts.
- Add books to a localStorage-backed cart, adjust quantities within available stock, and review cart totals.
- Submit customer and shipping details at checkout. On success, the catalog refreshes with updated stock and displays an order confirmation.
- Open **Orders** to view recent orders, statuses, purchased items, quantities, and totals.

## CodeZero AI Usage

CodeZero AI was used to implement and integrate the following project features:

1. **BookHaven Catalog UI & API integration** — created the responsive catalog, search and genre filters, book cards, loading and backend error states, and Axios requests to the books API.
2. **Shopping Cart with localStorage & stock validation** — added a cart drawer with quantity controls, removal, item count and subtotal, while persisting cart contents across refreshes and enforcing available stock.
3. **Orders API & Checkout Flow with MongoDB stock decrements** — added the Mongoose order model and order endpoints, validated order submissions and available inventory, decremented book stock transactionally, and connected the checkout form and confirmation experience.
4. **Order History view** — added an Orders header action and responsive drawer showing recent order details, with loading, empty, and error states.

## Runtime and lint notes

The frontend uses **Vite 5** and was developed with **Node.js v21**. On the Windows environment used for this project, the `oxlint` command could not start because its optional native binding (`@oxlint/binding-win32-x64-msvc`) was missing from the installed dependencies. Lint was therefore skipped; this is a tooling/dependency installation issue, not a reported lint result.
