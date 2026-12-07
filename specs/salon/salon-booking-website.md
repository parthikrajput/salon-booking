# Spec: Salon Booking Website

## Status
Approved

## Type
New Feature

## Goal
A website where salon customers book an appointment by choosing services, a staff member and a time slot, and get WhatsApp reminders. The owner manages services, staff, offers, website content and opening hours from an admin panel.

## Current State
- Nothing is built. The workspace has no source code.

## Proposed Change

### Customer side
- Pages: Home, Services with prices, Offers, Gallery, About, Contact, Book Appointment.
- Booking steps: choose one or more services, choose a staff member (or "Any available"), choose date and time, enter name and WhatsApp number, confirm.
- Only staff who can do all the chosen services are shown. If no one can do all of them, the customer is asked to book them separately.
- Customer name and WhatsApp number are required. The number is checked and saved in one format (+91 by default).
- A confirmation WhatsApp message is sent with a private link to view or cancel the booking.

### Languages
- English and Gujarati, with a switch on every customer page. English is the default, and the choice is remembered.
- The owner can enter service names, offers and website text in both languages. Empty Gujarati text falls back to English.
- WhatsApp messages to a customer use the language chosen while booking.
- The admin panel is in English only.

### Blocked numbers
- The admin can block a number from a booking or by typing it in, with an optional reason, and can unblock it.
- A blocked number cannot book online. The customer sees only "Please call the salon to book."
- Blocking shows that number's upcoming bookings so the admin can cancel them and free the slots.
- The admin sees each number's count of cancelled and no-show bookings, to spot repeat offenders.
- Blocking is manual; no number is blocked automatically.

### Slot rules
- A booking lasts as long as the total duration of its services.
- One staff member cannot have two bookings that overlap. A busy time is not offered, and the customer sees the next free times.
- Different staff members can be booked at the same time.
- "Any available" assigns the free staff member with the fewest bookings that day.
- Start times are every 15 minutes.
- A slot must fit inside salon opening hours and outside closed days, holidays and staff leave.
- The server checks the slot again while saving, in one database transaction, so two customers cannot take it at the same moment.
- All times use Asia/Kolkata.

### WhatsApp messages
- Use the official WhatsApp Business Cloud API from Meta. Unofficial tools can get the number banned.
- Messages: booking confirmation, reminder 2 hours before, reminder 30 minutes before, cancellation.
- The owner gets a message for every new or cancelled booking, with customer, services, staff and time.
- A reminder is skipped if its time had already passed when the booking was made.
- Cancelled bookings get no reminders.
- A scheduled job runs every minute, sends due reminders, records each one so it is sent only once, and retries failures up to 3 times while the appointment is still ahead.
- Without WhatsApp keys, messages are written to a log, so the site can be built and tested first.

### Admin panel (password login)
- Dashboard: today's bookings, upcoming bookings, count per staff member, failed messages.
- Bookings: list and filter, add a walk-in or phone booking, cancel, reschedule, mark completed or no-show.
- Services: add, edit, hide; name, category, price, duration, photo.
- Staff: add, edit, disable; photo, services they can do, weekly off, leave dates.
- Offers: add, edit; title, image, description, start and end date. Offers are shown on the site only; they do not change the booking price.
- Website content: home banner, about text, gallery images, address, phone, social links.
- Timings: opening and closing time per weekday, closed days, special holidays.
- Blocked numbers: list, add, remove.

### Technology
- One repository with npm workspaces: `FE/` and `BE/`, sharing a single root `node_modules` and one lock file.
- `FE/`: Next.js with TypeScript and Tailwind CSS. Customer website and admin panel. It gets all data from the backend.
- `BE/`: Node.js with Express and TypeScript. API, slot rules, WhatsApp messages and the reminder job.
- Database: Supabase (PostgreSQL), accessed only by the backend, using Drizzle ORM.
- Admin login: Supabase Auth. The backend checks the session on every admin request.
- Uploaded images: Supabase Storage.
- The backend must run on a server that stays on, so the reminder job can run every minute.

### Not in this version
- Online payment, customer accounts, multiple branches, reviews, reports and billing.

## Affected Files
All new:
- `package.json` (workspaces), `package-lock.json`, `.gitignore`, `README.md`
- `FE/package.json`, `FE/.env.example`
- `FE/src/app/(site)/` - customer pages
- `FE/src/app/admin/` - admin panel pages
- `BE/package.json`, `BE/.env.example`
- `BE/src/routes/` - public and admin endpoints
- `BE/src/db/` - schema, migrations, sample data
- `BE/src/lib/` - slots, booking, WhatsApp, reminders, auth
- `BE/tests/` - slot, booking conflict, blocking and reminder tests

## Design
The design is described in `specs/design/ui-design-system.md`.
- Mobile first, since most customers will book from a phone.
- Salon name, logo and photos are editable placeholders until the owner provides them.
- Text must stay readable (WCAG AA contrast).

## API Changes
- `GET /api/slots` - free start times for a date, services and staff choice.
- `POST /api/bookings` - create a booking; fails if the slot was just taken.
- `GET /api/bookings/[token]` - view a booking from the private link.
- `POST /api/bookings/[token]/cancel` - cancel from the private link.
- `GET /api/site` - services, staff, offers, gallery, content and timings for the website.
- `/api/admin/...` - manage bookings, services, staff, offers, content, timings, blocked numbers and uploads; requires an admin session.
- The backend accepts browser requests only from the website's address.

## Database Changes
Tables: services, staff, staff_services, staff_leaves, bookings, booking_services, messages, offers, gallery_images, site_content, business_hours, holidays, blocked_numbers.

Admin accounts are kept by Supabase Auth.

A database constraint rejects overlapping active bookings for the same staff member.

Row Level Security is on for every table with no public access, so customer data can be read only through the backend.

Text shown to customers has an English column and an optional Gujarati column. Each booking stores the customer's language.

Bookings keep a copy of each service's price and duration, so later edits do not change old records.

## Risks
- WhatsApp needs a Meta Business account, a phone number, approved message templates and a paid per-message charge. Approval can take days.
- Without phone verification, someone could make fake bookings and block slots. A limit per phone number and per network address, plus admin blocking, reduces this but does not stop it. A blocked person can book with another number.
- WhatsApp templates must be approved separately for English and Gujarati.
- Gujarati text needs a check by a Gujarati reader before launch.
- Check the backup and pause limits of the chosen Supabase plan before launch.
- Supabase secret keys must stay in `BE/.env` and never reach the frontend or git.
- Manual testing: real WhatsApp delivery, booking from a phone, image upload.

## Open Questions
Each has a default that applies if nothing else is said.
1. Salon name, logo, and gents, ladies or unisex? Default: placeholders, unisex.
2. Is there a phone number and Meta Business account for WhatsApp? Default: build with message logging, connect later.
3. Should customers verify their number with a WhatsApp code before booking? Default: no.
4. Online payment or advance? Default: no, pay at the salon.
5. Is a Supabase project created? Default: build the code first; it is needed to run and test.
6. Is hosting and a domain already bought? Default: choose at launch.

## Implementation Notes
- Phase 1 built on 2026-12-07: workspaces, database schema and migrations, admin login, design system, English and Gujarati. Later phases are not built.
- Admin access needs `app_metadata.role = admin`, set by `BE/scripts/create-admin.ts`; a signed-in account alone is not enough.
- The frontend uses Supabase only to log the admin in, with the public key.
- Migrations applied to the real Supabase database and checked there. Admin login was tested with a stand-in service only.
- Phase 2 built on 2026-12-07. Photos go to a public Supabase Storage bucket `images` (JPG, PNG, WebP, 5 MB). A replaced or removed photo stays in storage. Holiday reasons have one language field. Public `GET /api/site` leaves out staff until booking needs them.
- Phase 3 built on 2026-12-07. `GET /api/site` now gives active staff names, photos and services, but not weekly off or leave. No messages are created or sent until Phase 4.
- Choices made where this spec was silent: online booking up to 30 days ahead and at least 15 minutes before the start; at most 3 upcoming bookings per number online; 10 booking attempts per network address per hour; customers can cancel until the start time.
- Admin bookings can start earlier the same day (walk-ins), go up to 180 days ahead, and are not subject to blocking or limits. Rescheduling keeps the booking's length.
- Changing hours, leave or staff status does not cancel bookings already made.
- Behind a reverse proxy, set `TRUST_PROXY` or the address limit applies to everyone together.
- Phase 4 built on 2026-12-07, tested with a stand-in sender only; nothing was sent through Meta. Messages are saved with the booking and sent by a job that runs every 15 seconds. No database change was needed.
- A failed message is tried 4 times, 2 minutes apart. A 2 hour reminder that could not go out until 30 minutes before is skipped. If the backend stops during a send, that message can be sent twice.
- Walk-in and phone bookings get the same messages. Rescheduling moves the reminders but sends no message about the new time. Bookings made before Phase 4 get no messages unless rescheduled or cancelled.
- `OWNER_WHATSAPP` in `BE/.env` is the owner's alert number. Templates and setup: `BE/WHATSAPP.md`.
- Since numbers are not verified, a stranger can cause messages to someone else's number. Booking limits and blocking reduce this, and dots and slashes in names are broken up so they do not arrive as links.
- Phase 5 built on 2026-12-07: offers, website content (salon name, logo, home banner, about, address, phone, Instagram, Facebook, YouTube) and a gallery of up to 60 photos. An offer shows from its first to its last day and can be switched off, not deleted. Content and gallery are saved together. Removed photos stay in storage. No database change was needed. Sample data no longer adds a salon name.
- Phase 6 started on 2026-12-07. On the real database, 40 simultaneous requests gave no double booking. Writes for one staff member now take turns, which cut the worst case from 35 to 3 seconds. Error logs no longer include query values. Phone walk-through, Gujarati review and launch are open. Launch steps: `LAUNCH.md`.

## Change Request History
- Format: [Date] | [What changed] | [Why] | [Requested by]
