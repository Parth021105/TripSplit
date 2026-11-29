# TripSplit — Smart Group Trip Expense Tracker

**TripSplit** is a full-stack MERN web application built to manage group expenses during trips, outings, and vacations. It tracks multi-payer bills, supports 5 flexible splitting methods using integer-paise math, calculates real-time balances, and minimizes group debt transfers using a **Min-Cash-Flow Smart Settlement Algorithm**.

- **Live Web App (Vercel):** https://trip-split-virid.vercel.app
- **Live Backend API (Render):** https://tripsplit-api-vfao.onrender.com/api/health
- **GitHub Repository:** https://github.com/Parth021105/TripSplit

---

## Key Features

### 1. Multi-Trip Management
- Create, edit, search, filter (`Upcoming`, `Ongoing`, `Completed`, `Archived`), archive/restore, and delete independent trips.
- Custom cover presets or image URLs, trip dates, descriptions, and multi-currency support (default `INR ₹`).

### 2. Participant Management
- Add friends individually or in bulk (ideal for 10–15+ member trips).
- Soft-remove and restore participants without deleting or corrupting historical expenses and settlements.
- Dedicated **Participant Summary Page** (`/trips/:tripId/participants/:participantId`) with a step-by-step balance explanation, expense history, and settlement history.

### 3. Expense Tracking & Flexible Splitting
- **Multiple Payers:** Record single or multiple payers on a single bill (e.g., Rahul paid ₹12,000 + Aman paid ₹8,000).
- **5 Split Methods:**
  - **Equal Split** (with fair remainder-paise distribution)
  - **Unequal / Exact Amounts**
  - **Percentage Split** (Hamilton / Largest Remainder paise rounding)
  - **Share-Based / Weighted Split** (e.g., `2x`, `1x`)
  - **Selected Members** (exclude non-participants cleanly)
- **Integer-Paise Arithmetic:** All amounts are stored and computed in integer paise (`₹1 = 100 paise`) on the backend to eliminate floating-point precision bugs.
- **Extras:** 9 expense categories, receipt image upload (`multer`), search/filter/sort, and **Offline Expense Queue** with automatic sync when connectivity returns.

### 4. Smart Balances & Min-Cash-Flow Settlements
- Real-time ledger guaranteeing $\sum \text{NetBalance} = 0$ across every trip.
- **Min-Cash-Flow Algorithm:** Simplifies complex multi-friend debts into the minimum number of transfers.
- **Who-Owes-Whom Visual Graph:** Interactive SVG flow diagram showing debtors, creditors, and transfer amounts.
- **One-Click UPI Pay (`upi://pay?...`)** and **WhatsApp Settlement Summary Share**.
- Track settlement statuses (`Pending` → `Paid` → `Confirmed`) with payment method (`UPI`, `Cash`, `Bank Transfer`, `Other`), date, notes, and in-app reminders—without modifying original expenses.

### 5. Analytics Dashboard, Sharing & Notifications
- **Interactive Charts (Recharts):** Expenses by Category donut chart, Paid vs Share bar chart, Daily Spend timeline, and Top Contributors.
- **Reports:** Export trip expenses & balances to **CSV (Excel)** or **Print / Save PDF**.
- **Trip Sharing & Roles:** Shareable `/join/:token` invite links, 8-character trip invite codes, email invitations, and `Owner` / `Admin` / `Member` role permissions.
- **In-App Notifications:** Alerts for new/updated expenses, recorded/confirmed payments, new members, invitations, and reminders.
- **Modern SaaS UI:** Responsive desktop sidebar + mobile navigation, Light & Dark mode, toast notifications, and confirmation dialogs.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, React Router v7, Axios, Recharts, Lucide React |
| **Backend** | Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `multer`, `helmet`, `cors`, `morgan` |
| **Database** | MongoDB (Local or MongoDB Atlas) |
| **Testing** | Node.js built-in test runner (`node --test`) |
| **Deployment** | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |

---

## Project Structure

```text
Expense tracker/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── api/                # Axios client & domain API modules
│   │   ├── components/         # UI kit, landing, charts, expenses, participants, settlements, trips
│   │   ├── context/            # AuthContext, ThemeContext, ToastContext, OfflineQueueContext
│   │   ├── pages/              # Landing, Auth, Trips, TripWorkspace, ParticipantDetail, Profile, JoinTrip
│   │   └── utils/              # Currency (paise -> INR), CSV/PDF/WhatsApp/UPI helpers
│   ├── index.html
│   ├── package.json
│   ├── vercel.json             # SPA route rewrite config for Vercel
│   └── vite.config.js
│
├── server/                     # Node.js + Express backend
│   ├── src/
│   │   ├── config/             # env.js, db.js
│   │   ├── controllers/        # Auth, Trip, Participant, Expense, Settlement, Invite, Notification
│   │   ├── middleware/         # JWT auth, trip role guard, multer receipt upload
│   │   ├── models/             # User, Trip, TripParticipant, Expense, ExpenseSplit, Settlement, Invitation, Notification
│   │   ├── routes/             # REST API routers
│   │   ├── services/           # splitService, balanceService, settlementService, notificationService
│   │   ├── tests/              # finance.test.js unit tests
│   │   ├── utils/              # ApiError, asyncHandler, currencyUtils
│   │   ├── app.js
│   │   └── server.js
│   ├── uploads/                # Local receipt uploads directory
│   └── package.json
│
├── DEPLOYMENT.md               # Step-by-step cloud deployment guide
├── render.yaml                 # Render Blueprint configuration
└── README.md
```

---

## Prerequisites

Make sure you have the following installed on your system:
- **Node.js** (v18+ or LTS recommended — verified with `v26.13.0`)
- **npm** (comes with Node.js)
- **MongoDB** (either [MongoDB Community Server](https://www.mongodb.com/try/download/community) running locally on `127.0.0.1:27017` **or** a free [MongoDB Atlas](https://www.mongodb.com/atlas) connection string)
- **Git**

---

## Local Setup & Execution Guide

### 1. Clone the Repository
```bash
git clone https://github.com/Parth021105/TripSplit.git
cd TripSplit
```

### 2. Configure Backend Environment (`server/.env`)
Create a `.env` file inside the `server/` folder (you can copy `server/.env.example`):

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/tripsplit
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d
```

> If you are using **MongoDB Atlas** instead of local MongoDB, replace `MONGO_URI` with your `mongodb+srv://...` connection string.

### 3. Install Dependencies

Open two terminals (or split terminals in VS Code):

**Terminal 1 — Backend (`server/`):**
```bash
cd server
npm install
```

**Terminal 2 — Frontend (`client/`):**
```bash
cd client
npm install
```

### 4. Run the Application Locally

**Terminal 1 — Start Backend API (`http://localhost:5000`):**
```bash
cd server
npm run dev
```
You should see:
```text
MongoDB connected: 127.0.0.1/tripsplit
TripSplit server running in development mode on http://localhost:5000
```

**Terminal 2 — Start Frontend App (`http://localhost:5173`):**
```bash
cd client
npm run dev
```
Open **http://localhost:5173** in your browser.

*(Vite automatically proxies `/api` and `/uploads` requests to `http://localhost:5000` during development.)*

---

## Running Tests & Production Build

### Backend Unit Tests
Runs financial unit tests covering paise conversion, equal remainder distribution, unequal/percentage/share splits, validation guards, 15-friend balance checksum (`0`), and Min-Cash-Flow settlements:
```bash
cd server
npm test
```

### Frontend Production Build
```bash
cd client
npm run build
```

---

## API Overview

| Group | Base Path | Key Endpoints |
|---|---|---|
| **Health** | `/api/health` | `GET /` |
| **Auth** | `/api/auth` | `POST /signup`, `POST /login`, `POST /forgot-password`, `POST /reset-password`, `GET /me`, `PUT /profile` |
| **Trips** | `/api/trips` | `GET /`, `POST /`, `GET /:tripId`, `PUT /:tripId`, `PATCH /:tripId/archive`, `DELETE /:tripId` |
| **Participants** | `/api/trips/:tripId/participants` | `GET /`, `POST /`, `PUT /:participantId`, `DELETE /:participantId`, `POST /:participantId/restore`, `GET /:participantId/summary` |
| **Expenses** | `/api/trips/:tripId/expenses` | `GET /`, `POST /`, `PUT /:expenseId`, `DELETE /:expenseId`, `POST /receipt` |
| **Settlements** | `/api/trips/:tripId/settlements` | `GET /`, `POST /`, `PATCH /:settlementId/status`, `POST /remind`, `DELETE /:settlementId` |
| **Invitations** | `/api/invitations` & `/api/trips/:tripId/invitations` | `GET /mine`, `GET /preview/:token`, `POST /accept/:token`, `POST /join-code`, `POST /`, `DELETE /:inviteId` |
| **Notifications** | `/api/notifications` | `GET /`, `PATCH /:notificationId/read`, `PATCH /read-all` |

---

## Deployment

Full cloud deployment instructions for **MongoDB Atlas**, **Render**, and **Vercel** are documented in [DEPLOYMENT.md](./DEPLOYMENT.md).

