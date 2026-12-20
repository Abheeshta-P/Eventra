# Eventra API Reference

All routes are served by the Express backend (`backend/server.js`) and default to `http://localhost:5000`. Protected routes use JWT HTTP-only cookies verified via `verifyToken`.

## Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/signup/event-creator` | Public | Register a new Event Creator account |
| `POST` | `/api/auth/signup/service-provider` | Public | Register a Service Provider with up to 8 gallery images (`galleryImages`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and set HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/current-user` | JWT | Return current authenticated user profile |

## Event Creator (`/api/eventCreator`)

Requires valid JWT authentication (`verifyToken`).

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/eventCreator/pending-requests` | Fetch pending delivery and offline payment settlement requests |
| `GET` | `/api/eventCreator/categoryServices/:serviceCategory` | List service providers in a given category |
| `GET` | `/api/eventCreator/service/:id` | Fetch single service provider details |
| `POST` | `/api/eventCreator/services/batch` | Fetch details for multiple services in one request |
| `POST` | `/api/eventCreator/event/createEvent` | Create a new event and dispatch booking inquiries |
| `GET` | `/api/eventCreator/event/:id` | Fetch dashboard details for an event |
| `PATCH` | `/api/eventCreator/event/updateTodoParticipants/:id` | Sync participants, door check-ins, and checklist todos |
| `PATCH` | `/api/eventCreator/event/:eventId/service/:serviceId/status` | Confirm delivery completion and mark offline settlement |
| `DELETE` | `/api/eventCreator/event/deleteEvents` | Delete event records |
| `POST` | `/api/eventCreator/event/:eventId/send-invites` | Send batch HTML email invitations (capped at 50 recipients per request) |
| `POST` | `/api/eventCreator/event/:eventId/invitation-media` | Upload a custom invitation flyer or PDF (`invitationFile`, max 10 MB, JPG/PNG/WEBP/PDF) |
| `DELETE` | `/api/eventCreator/event/:eventId/invitation-media` | Remove uploaded invitation media from the event |
| `PATCH` | `/api/eventCreator/event/:eventId/rsvp-lock` | Toggle manual RSVP lock (`rsvpLocked`) on an event |

## Service Provider (`/api/serviceProvider`)

Requires valid JWT authentication (`verifyToken`).

| Method | Endpoint | Description |
|---|---|---|
| `PATCH` | `/api/serviceProvider/update/serviceDetails` | Update service profile, pricing, city, and description |
| `GET` | `/api/serviceProvider/getGalleryImages` | Fetch uploaded provider gallery images |
| `PATCH` | `/api/serviceProvider/updateGalleryImages` | Upload/update up to 8 gallery images (`newImages`) |
| `GET` | `/api/serviceProvider/bookings` | Fetch event booking requests for this provider |
| `PATCH` | `/api/serviceProvider/booking/:eventId/:serviceId/status` | Accept, decline, or request delivery verification for a booking |

## Public Portal & RSVP (`/api/public` & `/api/contact-us`)

Unauthenticated endpoints accessible by invitees and visitors.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/public/event/:id` | Fetch public event details, invitation media metadata, and optional matched invitee record (`?guestId=...` or `?email=...`) |
| `GET` | `/api/public/event/:id/invitation` | Stream event invitation image or PDF from Cloudinary (`?download=1` sets attachment headers for download) |
| `POST` | `/api/public/event/:id/rsvp` | Submit or update a guest RSVP (`attending`/`declined`, headcount, dietary preference, note up to 250 chars, normalized 10-digit Indian phone validation); rejects locked or past events with HTTP `403` |
| `POST` | `/api/contact-us` | Submit a contact inquiry message |
