# Eventra — Developer Setup & Installation Guide

This guide covers local setup, environment variables, directory layout, and development conventions for Eventra. See [README.md](./README.md) for the project overview and [docs/API.md](./docs/API.md) for endpoint documentation.

> [!NOTE]
> **Personal Project:** Eventra is currently maintained as a personal repository and is not accepting external pull requests.

## Prerequisites

* **Node.js** `v18.0.0` or higher
* **npm** `v9.0.0` or higher
* **MongoDB** (local `mongodb://localhost:27017` or a [MongoDB Atlas](https://www.mongodb.com/atlas) URI)
* **Git**

## Installation & Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/Abheeshta-P/Eventra.git
   cd Eventra
   ```

2. Install backend dependencies:
   ```bash
   cd backend
   npm install
   ```

3. Install frontend dependencies:
   ```bash
   cd ../frontend
   npm install
   ```

## Environment Configuration

### Backend (`backend/.env`)

Create `backend/.env`:

```env
PORT=5000
MONGODB=mongodb://localhost:27017/eventra
JWT_SECRET=your_secure_jwt_secret_key_here

# Optional: Gmail SMTP (leave blank to log emails to console in Mock Mailer mode)
EMAIL=your_company_email@gmail.com
PASS=your_gmail_app_password

# Required for Service Provider gallery and Event custom invitation uploads
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

> **Tip:** If `EMAIL` or `PASS` are omitted, Eventra runs in **Mock Mailer** mode and prints outgoing invitation/notification payloads safely to the backend terminal.

### Frontend (`frontend/.env.local`)

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

## Running Locally

1. Start MongoDB (`mongod` locally or ensure your Atlas cluster is reachable).

2. Start the Express API server from `backend/`:
   ```bash
   npm run dev
   ```
   Runs at `http://localhost:5000` with Nodemon hot-reload (`nodemon.json`).

3. Start the Next.js frontend from `frontend/`:
   ```bash
   npm run dev
   ```
   Runs at `http://localhost:3000`.

### Build & Lint Verification

From the repository root or `frontend/`:

```bash
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Project Structure

```
Eventra/
├── backend/
│   ├── conf.js                         # Environment loader
│   ├── connection.js                   # MongoDB connection setup
│   ├── constants/                      # Shared categories and length limits
│   ├── controller/                     # Route business logic
│   ├── middleware/
│   │   ├── index.js                    # JWT verifyToken and provider gallery multer setup
│   │   └── uploadInvitation.js         # Invitation image/PDF multer upload (10 MB limit)
│   ├── models/                         # Mongoose schemas (User, Event, ServiceProvider)
│   ├── routes/                         # auth, eventCreator, serviceProvider, public
│   ├── utils/                          # Nodemailer helper & Cloudinary client
│   └── server.js                       # Express app entrypoint
├── docs/
│   └── API.md                          # REST endpoint reference
└── frontend/
    └── src/
        ├── app/
        │   ├── dashboard/              # Event Creator & Service Provider dashboards
        │   ├── rsvp/[eventId]/         # Public RSVP portal & preview mode
        │   ├── login/                  # Authentication page
        │   └── signup/                 # Role-based registration pages
        ├── components/                 # Shared UI (ParticipantsList, PdfViewer, Loading, etc.)
        ├── constants/                  # Categories, input limits, and URLs
        ├── store/                      # Redux Toolkit slices
        └── utils/                      # API service clients
```

## Developer Conventions

* **Access Boundaries**: Authenticated creator routes sit under `/api/eventCreator` and provider routes under `/api/serviceProvider` behind `verifyToken`. Public guest RSVP access lives at `/rsvp/[eventId]` (frontend) backed by `/api/public/*` (backend).
* **Validation Limits**: Name lengths are enforced consistently across UI and backend (`MAX_NAME_LENGTH = 50`, `MAX_PROVIDER_NAME_LENGTH = 60`, `MAX_EVENT_NAME_LENGTH = 80`). Guest phone numbers validate 10-digit Indian mobile numbers (`6–9`, normalizing `+91`/`91` prefixes).
* **UI Palette & Icons**: Neutral zinc styling (`bg-zinc-100`, `border-zinc-300`, `text-zinc-900`) with `#03089a` accents, `react-icons/hi` icons instead of raw emojis, and `min-w-0` / `truncate` / `break-words [overflow-wrap:anywhere]` overflow guards.
