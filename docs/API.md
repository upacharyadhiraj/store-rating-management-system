# REST API Documentation

Base URL: `http://localhost:5000/api`

All private endpoints accept authentication via either:
- **HttpOnly Cookie** (`sr_auth_token`) with header `X-Requested-With: XMLHttpRequest` on `POST`/`PATCH`/`PUT`/`DELETE` (used by the React web app)
- **Bearer Token** header: `Authorization: Bearer <token>` (convenient for Postman / API clients)

---

## Health Check

### `GET /api/health`
Public endpoint to verify server and PostgreSQL database connectivity.

**Response `200 OK`:**
```json
{
  "success": true,
  "status": "ok",
  "service": "Store Rating Management System API",
  "database": "connected",
  "timestamp": "2026-12-23T06:45:00.000Z"
}
```

---

## Authentication Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | Public | Registers a new `NORMAL_USER` account |
| `POST` | `/api/auth/login` | Public | Authenticates any role and sets JWT cookie + returns token |
| `POST` | `/api/auth/logout` | Public | Clears the authentication cookie |
| `GET` | `/api/auth/me` | Any Role | Returns authenticated user profile |
| `PATCH` | `/api/auth/change-password` | Any Role | Updates authenticated user's password |

### Validation Rules
- `name`: 20–60 characters (trimmed)
- `email`: valid email format, unique, lowercased
- `address`: required, max 400 characters
- `password`: 8–16 characters, at least 1 uppercase letter, at least 1 special character
- `rating`: integer between `1` and `5`

---

## System Admin Endpoints (`SYSTEM_ADMIN` only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/admin/dashboard` | Returns totals (`totalUsers`, `totalStores`, `totalRatings`, `overallAverageRating`, `roleCounts`) and recent activity |
| `POST` | `/api/admin/users` | Creates a `SYSTEM_ADMIN`, `NORMAL_USER`, or `STORE_OWNER` user |
| `GET` | `/api/admin/users` | Lists users with search, filters (`name`, `email`, `address`, `role`), sorting, and pagination |
| `GET` | `/api/admin/users/:id` | Full user details including owned stores & average rating for `STORE_OWNER` |
| `GET` | `/api/admin/stores` | Lists stores with search, filters (`name`, `email`, `address`), sorting, pagination, owner, and average rating |
| `POST` | `/api/admin/stores` | Creates a store assigned to an existing `STORE_OWNER` |
| `PATCH` | `/api/admin/stores/:id/owner` | Assigns or reassigns a store's `STORE_OWNER` |

Query parameters supported on list endpoints:
- `search`, `name`, `email`, `address`, `role` (users only)
- `sortBy`: `name`, `email`, `address`, `role` (users), `averageRating`, `ratingCount` (stores), `createdAt`
- `sortOrder`: `asc` | `desc`
- `page`: default `1`
- `limit`: default `10`, max `100`

---

## Normal User Endpoints (`NORMAL_USER` only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/stores` | Lists stores with overall average rating, rating count, and the user's submitted rating |
| `GET` | `/api/stores/:id` | Fetches single store details with overall average rating and the user's rating |
| `GET` | `/api/ratings/my` | Fetches all ratings submitted by the authenticated user |
| `POST` | `/api/ratings` | Submits a rating `{ storeId, rating }` (`409` if already rated) |
| `PATCH` | `/api/ratings/:id` | Modifies the user's own existing rating `{ rating }` (`403` if another user's rating) |

---

## Store Owner Endpoints (`STORE_OWNER` only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/owner/dashboard` | Returns owner's store count, total ratings, average rating, rating distribution, and recent ratings |
| `GET` | `/api/owner/stores` | Lists only stores owned by the authenticated `STORE_OWNER` |
| `GET` | `/api/owner/ratings` | Lists user rating submissions for owned stores only (supports optional `storeId` verified against ownership) |

---

## HTTP Status Codes

- `200 OK`: Successful read/update/logout
- `201 Created`: Resource created
- `400 Bad Request`: Validation failure or invalid parameters
- `401 Unauthorized`: Missing/expired/invalid token or bad login
- `403 Forbidden`: Role mismatch, CSRF header missing on cookie mutation, or IDOR attempt
- `404 Not Found`: Resource or route not found
- `409 Conflict`: Duplicate email or duplicate store rating by same user
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Unexpected server error
