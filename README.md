# StudioMaderas — Canvas Presentation Editor

A Canva-inspired web editor for creating, editing, and downloading visual content (presentations, flyers, designs) using an interactive canvas. Includes subscription management, role-based authentication, cloud storage, and a template system.

---

## Architecture

```
Canva-Js/
├── StudioBackend/       # REST API — Node.js + Express
└── StudioMaderas/       # SPA — React + Vite + Fabric.js
```

The frontend communicates with the backend through a Vite dev proxy (`/api → localhost:4000`). In production, both must be configured with the real URL.

---

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend | React | 19.2.4 |
| Bundler | Vite | 5.4.21 |
| Canvas | Fabric.js | 7.2.0 |
| Backend | Node.js + Express | 5.2.1 |
| Database | MongoDB Atlas | Driver 7.1.0 |
| Auth | JWT + HTTP-Only Cookies | jsonwebtoken 9.x |
| Storage | Backblaze B2 (S3-compatible) | AWS SDK v3 |
| Payments | Stripe | 20.x |
| Linting | ESLint (Standard) | — |

---

## Prerequisites

- Node.js `>= 20.x`
- npm `>= 10.x`
- [MongoDB Atlas](https://www.mongodb.com/atlas) account
- [Backblaze B2](https://www.backblaze.com/b2/cloud-storage.html) account
- [Stripe](https://stripe.com) account (for payments/webhooks)

---

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/GerardoCoronel98/Canva-Js.git
cd Canva-Js
```

### 2. Install backend dependencies

```bash
cd StudioBackend
npm install
```

### 3. Install frontend dependencies

```bash
cd ../StudioMaderas
npm install
```

---

## Environment Variables

### Backend — `StudioBackend/.env`

Create the file `StudioBackend/.env` with the following variables:

```env
# Server
PORT=4000

# Database
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?appName=<app>

# Authentication
SECRET_JWT_KEY=your_jwt_secret_key
SALT_ROUNDS=10

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Public backend URL (used in webhooks and payment links)
URL=http://localhost:4000

# Backblaze B2 (S3-compatible storage)
B2_KEY_ID=your_key_id
B2_APPLICATION_KEY=your_application_key
B2_BUCKET_NAME=your_bucket_name
B2_ENDPOINT=https://s3.<region>.backblazeb2.com
```

### Frontend — `StudioMaderas/.env` _(optional)_

In development the frontend uses the Vite proxy and needs no backend URL.
For production, create `StudioMaderas/.env`:

```env
VITE_API_URL=https://your-backend.com
```

---

## Running in Development

Open two terminals:

**Terminal 1 — Backend:**
```bash
cd StudioBackend
npm run dev
# Server running at http://localhost:4000
```

**Terminal 2 — Frontend:**
```bash
cd StudioMaderas
npm run dev
# App running at http://localhost:5173
```

The frontend automatically proxies all `/api/*` calls to `http://localhost:4000`.

---

## Project Structure

### Backend — `StudioBackend/`

```
StudioBackend/
├── index.js                    # Entry point: connects MongoDB and starts Express
└── src/
    ├── app.js                  # Registers middlewares and routes
    ├── middleware/
    │   ├── session.js          # Validates JWT from cookie, populates req.session.user
    │   ├── subscription.js     # Checks active subscription status
    │   └── upload.js           # Multer configuration for file uploads
    ├── repositories/
    │   ├── user.repository.js       # User CRUD + MongoDB connection
    │   ├── plantillas.repository.js # Saved designs CRUD
    │   └── contenido.repository.js  # Lab content CRUD
    ├── routes/
    │   ├── auth.js             # POST /login, /register, /logout — GET /verify
    │   ├── admin.js            # POST /admin/set-role
    │   ├── content.js          # GET/POST/DELETE /content (B2 files)
    │   ├── lab.js              # GET/POST /lab
    │   ├── plantillas.js       # GET/POST/PUT/DELETE /plantillas
    │   └── webhook.js          # POST /webhook (Stripe events)
    └── storage/
        └── b2.js               # AWS SDK client configured for Backblaze B2
```

### Frontend — `StudioMaderas/`

```
StudioMaderas/
├── index.html
├── vite.config.js              # Dev proxy: /api → localhost:4000
└── src/
    ├── main.jsx                # Entry point: AuthGate (Login | Navigation)
    ├── index.css               # Global styles
    ├── services/
    │   └── api.js              # Centralized HTTP client (fetch with cookies)
    ├── hooks/
    │   └── usePreviewUrl.js    # Hook for generating B2 presigned URLs
    ├── Navigation/
    │   ├── Navigation.jsx      # Main layout with sidebar
    │   ├── Navigation.css
    │   └── screenRegistry.jsx  # Screen route map
    ├── Constants/
    │   ├── Colors.jsx          # App color palette
    │   ├── Images.jsx          # Asset references
    │   └── sidebarConfig.jsx   # Sidebar menu item configuration
    ├── Components/
    │   ├── CanvasEditor/       # Main Fabric.js canvas editor
    │   ├── FabricCanvas/       # Fabric.js wrapper with events and serialization
    │   ├── RestrictedEditor/   # Read-only editor for non-subscribers
    │   ├── SideMenu/           # Icon-based navigable sidebar
    │   └── MaterialDetailView/ # Material detail view
    ├── Screens/
    │   ├── Login/              # Authentication form
    │   ├── Homepage/           # Main screen after login
    │   ├── Laboratorio/        # Lab — custom content management
    │   ├── RestrictedLaboratorio/ # Restricted view for non-subscribers
    │   ├── MisDisenos/         # Gallery of user's saved designs
    │   └── Configuration/      # Account and subscription settings
    └── Images/
        └── Icons/              # UI icon SVGs
```

---

## API Routes

### Authentication

| Method | Route | Description | Auth |
|---|---|---|---|
| `POST` | `/register` | Create a new user | No |
| `POST` | `/login` | Login — sets JWT cookie | No |
| `POST` | `/logout` | Invalidates the session | Yes |
| `GET` | `/verify` | Verifies token and returns user data | Yes |

### Admin

| Method | Route | Description | Auth |
|---|---|---|---|
| `POST` | `/admin/set-role` | Assign a role to a user | Admin |

### Content (Backblaze B2)

| Method | Route | Description | Auth |
|---|---|---|---|
| `GET` | `/content` | List user's files in B2 | Yes |
| `POST` | `/content` | Upload a file to B2 | Yes |
| `DELETE` | `/content/:id` | Delete a file from B2 | Yes |

### Lab

| Method | Route | Description | Auth |
|---|---|---|---|
| `GET` | `/lab` | List lab content | Yes |
| `POST` | `/lab` | Upload lab content | Yes + Subscription |

### Templates (Designs)

| Method | Route | Description | Auth |
|---|---|---|---|
| `GET` | `/plantillas` | List user's saved designs | Yes |
| `POST` | `/plantillas` | Save a design (canvas JSON) | Yes |
| `PUT` | `/plantillas/:id` | Update an existing design | Yes |
| `DELETE` | `/plantillas/:id` | Delete a design | Yes |

### Webhooks

| Method | Route | Description |
|---|---|---|
| `POST` | `/webhook` | Receives Stripe events (payments, subscriptions) |

---

## Authentication Flow

```
1. POST /login → Backend validates credentials
2. Backend signs JWT and sends it as an HTTP-Only cookie
3. Frontend never accesses the token directly (httpOnly)
4. Every request sends the cookie automatically
5. sessionMiddleware validates the JWT and populates req.session.user
6. subscriptionMiddleware checks active status on protected routes
```

---

## Production Build

### Frontend

```bash
cd StudioMaderas
npm run build
# Output in StudioMaderas/dist/
```

### Backend

No build step required. In production, replace `npm run dev` with:

```bash
node index.js
```

Or use a process manager like [PM2](https://pm2.keymetrics.io/):

```bash
pm2 start index.js --name studio-backend
```

---

## Security Notes

- `StudioBackend/.env` is excluded from the repository via `.gitignore` — **never commit it**
- JWT cookies are sent with `httpOnly: true` to prevent JavaScript access
- B2 file URLs are generated as presigned URLs with a short expiration time
- Stripe webhooks are verified with `STRIPE_WEBHOOK_SECRET` to prevent forged requests

---

## Author

Gerardo Coronel — [GerardoCoronel98](https://github.com/GerardoCoronel98)
