# Store Rating Management System

A full-stack web application where users can register, browse registered stores, and submit ratings between 1 and 5 stars. Built with role-based access for **System Admins**, **Normal Users**, and **Store Owners**.

---

## Project Overview

This application provides a single login system that redirects each user to the dashboard for their assigned role:
- Customers discover stores, search by name or address, view average ratings, and submit or update their own 1–5 star ratings.
- Store owners monitor performance metrics and see which customers rated their stores.
- System administrators manage users, stores, owner assignments, and overall platform statistics.

All metrics, ratings, and averages are calculated dynamically from PostgreSQL.

---

## Technology Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 18, Vite 5, JavaScript, Tailwind CSS 3, React Router DOM 6, Axios, Lucide React |
| **Backend** | Node.js, Express.js 4 (MVC architecture) |
| **Database** | PostgreSQL, Prisma ORM 5 |
| **Auth & Security** | JWT (HttpOnly cookies + Bearer support), bcryptjs, Zod, Helmet, CORS, Express Rate Limit |
| **Testing** | Automated API smoke tests (`backend/tests/api.smoke.test.js`) + Postman Collection |

---

## User Roles & Features

### 1. System Admin (`SYSTEM_ADMIN`)
- Dashboard displaying total users, stores, submitted ratings, and overall average rating.
- Add new Normal User, Store Owner, and System Admin accounts.
- Add new stores and assign or reassign Store Owners.
- Search, filter (name, email, address, role), sort (ascending/descending), and paginate users and stores.
- View complete user details, including owned stores and average ratings for Store Owners.

### 2. Normal User (`NORMAL_USER`)
- Public signup (always creates a `NORMAL_USER` account).
- View and search stores by name and address.
- View each store's overall average rating, total ratings, and their own submitted rating.
- Submit a 1–5 star rating (one rating per store per user) and update it anytime.
- Update account password securely.

### 3. Store Owner (`STORE_OWNER`)
- Dashboard with assigned stores, average rating, total ratings, and 1–5 star rating distribution.
- View customer rating submissions (name, email, store, rating, date) for their own stores only.
- Search, filter by store, sort, and paginate submissions.
- Update account password securely.

---

## Validation Rules

- **Name**: 20 to 60 characters
- **Address**: Required, maximum 400 characters
- **Email**: Valid email format, unique
- **Password**: 8 to 16 characters, at least one uppercase letter, and at least one special character
- **Rating**: Integer between 1 and 5

---

## Project Structure

```text
store-rating-management-system/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── config/          # Environment & Prisma setup
│   │   ├── controllers/     # Request/response handlers
│   │   ├── middleware/      # Auth, RBAC, Zod validation, errors
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic & DB queries
│   │   ├── utils/           # Helpers (JWT, errors, pagination)
│   │   ├── validators/      # Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   └── api.smoke.test.js
│   ├── .env.example
│   ├── package.json
│   └── package-lock.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios instance & API wrappers
│   │   ├── components/      # Reusable UI & layout components
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Public, Admin, User, Owner pages
│   │   ├── utils/           # Constants, formatters, validators
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── docs/
│   ├── API.md
│   └── postman_collection.json
├── screenshots/
├── .gitignore
└── README.md
```

---

## Database Setup

1. Ensure PostgreSQL is running locally on port `5432`.
2. Create a database (for example `store_rating_prisma_db`):
   ```sql
   CREATE DATABASE store_rating_prisma_db;
   ```
3. The schema enforces foreign keys, unique email addresses, a unique `(user_id, store_id)` rating constraint, `CHECK` constraints (`rating` between 1 and 5, field length limits), and triggers ensuring store owners always have the `STORE_OWNER` role.

---

## Environment Configuration

### Backend (`backend/.env`)
Copy the example file and fill in your local values:
```bash
cp backend/.env.example backend/.env
```

```env
NODE_ENV=development
PORT=5000
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/store_rating_prisma_db?schema=public"
JWT_SECRET="replace-with-a-strong-random-secret-at-least-32-chars"
JWT_EXPIRES_IN="1d"
COOKIE_NAME="sr_auth_token"
CLIENT_URL="http://localhost:5173"
```

### Frontend (`frontend/.env`)
```bash
cp frontend/.env.example frontend/.env
```

```env
VITE_API_URL=http://localhost:5000/api
```

---

## Installation & Running Locally

### 1. Backend
```bash
cd backend
npm ci
npx prisma migrate deploy
npx prisma generate
npm run prisma:seed
npm run dev
```
- API URL: `http://localhost:5000`
- Health Check: `http://localhost:5000/api/health`

### 2. Frontend
Open a second terminal:
```bash
cd frontend
npm ci
npm run dev
```
- App URL: `http://localhost:5173`

---

## Demo Login Credentials (Development Only)

Created by `npm run prisma:seed`:

| Role | Email | Password |
|------|-------|----------|
| `SYSTEM_ADMIN` | `admin@storerate.dev` | `Admin@1234` |
| `NORMAL_USER` | `user@storerate.dev` | `User@1234` |
| `STORE_OWNER` | `owner@storerate.dev` | `Owner@1234` |

---

## Testing

With the backend server running:
```bash
cd backend
npm test
```

For manual API testing, import `docs/postman_collection.json` into Postman. See [docs/API.md](./docs/API.md) for endpoint details.

---

## Screenshots

Add screenshots inside the `screenshots/` directory:
- `screenshots/login.png` — Login Page
- `screenshots/admin-dashboard.png` — Admin Dashboard
- `screenshots/user-stores.png` — Normal User Store Listing
- `screenshots/owner-dashboard.png` — Store Owner Dashboard
