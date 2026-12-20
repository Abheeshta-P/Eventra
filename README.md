<h1 align="center">Eventra</h1>

<p align="center">
  <strong>Event Operating System & Vendor Marketplace — plan events, book vendors, showcase custom digital invitations, and track RSVPs in real time.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-2.0.0-blue.svg" alt="Version 2.0.0" />
  <img src="https://img.shields.io/badge/Next.js-14-black.svg" alt="Next.js" />
  <img src="https://img.shields.io/badge/Node.js-Express-green.svg" alt="Node.js" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose-emerald.svg" alt="MongoDB" />
  <img src="https://img.shields.io/badge/TailwindCSS-Zinc-zinc.svg" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/License-All_Rights_Reserved-red.svg" alt="License" />
</p>

## Overview

**Eventra** brings event organizers and service providers together in a single workspace. Hosts can plan events, book and settle verified vendors (caterers, decorators, venues, photographers, and more), design or upload custom PDF/image invitations, and manage guest RSVPs and door check-ins from one dashboard.

## Architecture & Tech Stack

```
┌────────────────────────────────────────────────────────┐
│                   Next.js 14 Client                    │
│  (App Router • Tailwind CSS • Redux Toolkit • pdf.js)  │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP / REST (JSON)
                            ▼
┌────────────────────────────────────────────────────────┐
│                 Express.js Backend API                 │
│  (JWT Auth • Role Middleware • Nodemailer • Proxy)     │
└─────────────┬──────────────────────────┬───────────────┘
              │                          │
              ▼                          ▼
     ┌─────────────────┐       ┌──────────────────┐
     │ MongoDB Cluster │       │ Cloudinary Media │
     │  (Mongoose ODM) │       │ (Media & Invites)│
     └─────────────────┘       └──────────────────┘
```

* **Frontend**: Next.js 14 (App Router), React 18, Tailwind CSS, Redux Toolkit, and `pdfjs-dist` for inline multi-page invitation PDF rendering.
* **Backend**: Node.js & Express.js (ES Modules) split into authenticated creator/provider routers and unauthenticated public RSVP & media-streaming endpoints.
* **Auth & Security**: JWT sessions stored in HTTP-only cookies with server-side `verifyToken` checks and role-scoped routes.
* **Database & Media**: MongoDB (Mongoose ODM) for users, events, bookings, and invitee records; Cloudinary for provider galleries and custom event invitation files.
* **Email Dispatch**: Centralized Nodemailer SMTP client (`backend/utils/mailer.js`) with branded HTML templates and automatic console mock fallback in development.

## Key Features

### Event Creators
* **Guided Event Setup & Vendor Booking**: Create events by type, location, and date, browse category providers, and manage booking approvals, delivery confirmations, and offline payment settlements.
* **Custom Digital Invitations & Canva**: Design invitations in Canva or upload custom flyers/PDFs (`JPG`, `PNG`, `WEBP`, `PDF` up to 10 MB) hosted on Cloudinary and rendered interactively alongside the RSVP form.
* **Guest List & Invite Dispatch**: Compact, searchable auto-saving guest table with single add, CSV bulk import (up to 100 contacts per import), batch email sending (up to 50 recipients per batch), one-click WhatsApp RSVP sharing, and live door check-in toggles.
* **Organizer Controls**: Preview guest experience via Preview Mode (`?preview=1`), lock/reopen incoming RSVPs (`rsvpLocked`), and track preparation with per-event task checklists.

### Service Providers
* **Portfolio & Gallery Management**: Showcase services, pricing tiers, city coverage, and up to 8 gallery images.
* **Booking Workflow**: Review client inquiries, accept or decline requests, and request delivery verification once completed.

### Public RSVP Portal (`/rsvp/:eventId`)
* **Personalized Invitee Detection**: Recognizes guests via `?guestId=` or `?email=` links and persists verified guest edits without creating duplicate entries.
* **Structured Responses**: Collects attendance status, headcount, dietary preference, validated 10-digit Indian phone numbers, and notes (up to 250 characters).
* **Invitation Viewer & Download**: Renders uploaded posters or multi-page PDFs cleanly with same-height responsive framing and formatted file downloads.

## Screenshots

| **Landing Page** | **Sign Up (Service Provider)** |
|---|---|
| <img src="https://github.com/user-attachments/assets/6bb88440-4acf-42c3-9bd9-9074df33a8cb" width="500" alt="Landing page"> | <img src="https://github.com/user-attachments/assets/ab741b92-b595-4c77-b54c-f08de0b709b0" width="500" alt="Sign Up"> |

| **Sign Up (Event Creator)** | **Login** |
|---|---|
| <img src="https://github.com/user-attachments/assets/2b2dce36-b124-4081-8ae0-78233afb6873" width="500" alt="Sign Up Creator"> | <img src="https://github.com/user-attachments/assets/7e7456b6-1b94-4549-bc2e-1421d023c616" width="500" alt="Login"> |

| **Dashboard (Event Creator)** | **Dashboard (Service Provider)** |
|---|---|
| <img src="https://github.com/user-attachments/assets/b5c1f72a-902d-4d15-8f8d-4774c50b7b4b" width="500" alt="Dashboard Creator"> | <img src="https://github.com/user-attachments/assets/034d1044-cfb6-4350-8647-aa10fca662c8" width="500" alt="Dashboard Provider"> |

| **Email (Event Creator)** | **Email (Service Provider)** |
|---|---|
| <img src="https://github.com/user-attachments/assets/6cd5a39c-46a0-4fb2-a535-9103ce8553be" width="500" alt="Email Creator"> | <img src="https://github.com/user-attachments/assets/fc859802-2a2c-4f5c-9812-8af167f79485" width="500" alt="Email Provider"> |

## Roadmap

- [x] **Feature 1**: Two-Way Vendor Booking & Offline Settlement Flow
- [x] **Feature 2**: Public Digital RSVP Portal, Custom Invitations & Invitee Management Hub
- [ ] **Feature 3**: Smart Event Budget Tracker (Target budget vs. actual costs breakdown)
- [ ] **Feature 4**: Service Provider Ratings & Verified Reviews
- [ ] **Feature 5**: Advanced Vendor Discovery & Filtering (Price range, distance, category, rating)
- [ ] **Feature 6**: Event Countdown & Readiness Widget
- [ ] **Feature 7**: Calendar Sync (`.ics` / Google Calendar) & Schedule Export

## Documentation

* **[DEVELOPMENT.md](./DEVELOPMENT.md)** — Prerequisites, environment variables, local dev commands, and directory layout.
* **[docs/API.md](./docs/API.md)** — Backend REST endpoints, authentication boundaries, and public RSVP/media routes.

## Collaboration & License

> [!NOTE]
> **Currently not open to collaboration.** This repository is a personal project and is not accepting external pull requests.

**© Abheeshta-P. All Rights Reserved.**
