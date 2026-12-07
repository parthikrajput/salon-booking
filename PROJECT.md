# Salon Booking: Project Plan and Progress

The one place to review the structure, features, progress and remaining work for the whole project.
Detailed rules are in the [spec](specs/salon/salon-booking-website.md). If the two disagree, the spec wins and this file must be corrected.

**Last updated:** 2026-12-07

## 1. Where We Are

- **Stage:** planning. No app code has been written.
- **Spec status:** Draft. Building starts after it is approved.
- **Next step:** approve the spec, then start Phase 1.

## 2. Progress at a Glance

Status is one of: **Pending**, **In progress**, **Done**, **Blocked**.

| ID | Feature | Phase | Status |
|----|---------|-------|--------|
| F01 | Project setup | 1 | In progress |
| F02 | Database | 1 | Pending |
| F03 | Admin login | 1 | Pending |
| F04 | Design system and languages | 1 | Pending |
| F05 | Services management | 2 | Pending |
| F06 | Staff management | 2 | Pending |
| F07 | Opening hours and holidays | 2 | Pending |
| F08 | Slots and booking | 3 | Pending |
| F09 | View and cancel booking | 3 | Pending |
| F10 | Admin bookings and dashboard | 3 | Pending |
| F11 | Blocked numbers and abuse limits | 3 | Pending |
| F12 | WhatsApp messages and reminders | 4 | Pending |
| F13 | Offers | 5 | Pending |
| F14 | Website content and gallery | 5 | Pending |
| F15 | Testing and launch | 6 | Pending |

## 3. Phases

| Phase | Result when finished |
|-------|----------------------|
| 1. Foundation | FE and BE run, database exists, admin can log in |
| 2. Salon setup | Admin can enter services, staff and timings |
| 3. Booking | Customers can book, with no double booking |
| 4. WhatsApp | Confirmations and reminders are sent |
| 5. Website | Offers, gallery and content are editable and shown |
| 6. Launch | Tested and live |

## 4. Structure

`FE/` shows pages and calls the API. `BE/` holds all rules and is the only part that talks to the database.

```
Browser -> FE (Next.js) -> BE (Express) -> Supabase (database, login, images)
                             |
                             +-> WhatsApp Cloud API (messages, reminders)
```

**Exists now:** `package.json`, `FE/package.json`, `BE/package.json`.
**Planned:** everything else below.

```
salon-booking/
  package.json            npm workspaces, one shared node_modules
  PROJECT.md              this file
  specs/                  detailed rules
  FE/
    src/app/(site)/       home, services, offers, gallery, contact, book, my booking
    src/app/admin/        login, dashboard, bookings, services, staff, offers,
                          content, timings, blocked numbers
    src/components/       shared UI
    src/lib/              API client, language text (en, gu)
  BE/
    src/server.ts         app start
    src/routes/           public and admin endpoints
    src/lib/              slots, booking, whatsapp, reminders, auth
    src/db/               schema, migrations, sample data
    tests/
```

## 5. Features and Tasks

Tick a box only when the task is built and checked.

### F01 Project setup
- [x] Repository: create and push to GitHub
- [x] Repository: `FE/` and `BE/` npm workspaces
- [ ] FE: Next.js, TypeScript, Tailwind CSS
- [ ] BE: Express, TypeScript, test runner
- [ ] FE and BE: `.env.example` files
- [ ] README: how to install and run

### F02 Database
- [ ] Owner: create the Supabase project
- [ ] DB: all tables (section 7)
- [ ] DB: constraint against overlapping bookings
- [ ] DB: Row Level Security on every table
- [ ] DB: sample data
- [ ] Test: two overlapping bookings are rejected

### F03 Admin login
- [ ] DB: admin account in Supabase Auth
- [ ] BE: check the session on every admin request
- [ ] FE: login, logout, protected admin pages
- [ ] Test: admin requests without a session are rejected

### F04 Design system and languages
- [ ] FE: colours, fonts, buttons, form fields (Luxury, Minimal, Barber)
- [ ] FE: header, footer, mobile menu, admin layout
- [ ] FE: English and Gujarati switch, English by default
- [ ] Check: contrast, and layout on a phone

### F05 Services management
- [ ] BE: add, edit, hide services; photo upload
- [ ] FE admin: services screen
- [ ] FE site: services and prices page
- [ ] Test: hidden services are not shown or bookable

### F06 Staff management
- [ ] BE: add, edit, disable staff; services they do; weekly off; leave
- [ ] FE admin: staff screen
- [ ] Test: input checks and disabled staff

### F07 Opening hours and holidays
- [ ] BE: hours per weekday, closed days, holidays
- [ ] FE admin: timings screen
- [ ] FE site: show opening hours
- [ ] Test: closing time must be after opening time

### F08 Slots and booking
- [ ] BE: free slots from duration, hours, holidays, leave and bookings
- [ ] BE: "Any available" staff choice
- [ ] BE: create booking safely when two people pick one slot
- [ ] FE site: steps for services, staff, date and time, name and number, confirm
- [ ] FE site: messages for no free slot and slot just taken
- [ ] Test: slot rules and double booking

### F09 View and cancel booking
- [ ] BE: read and cancel a booking by private link
- [ ] FE site: my booking page with cancel
- [ ] Test: cancelled slot becomes free; a wrong link shows nothing

### F10 Admin bookings and dashboard
- [ ] BE: list, filter, walk-in booking, reschedule, cancel, completed, no-show
- [ ] BE: dashboard totals
- [ ] FE admin: bookings screen
- [ ] FE admin: dashboard with today, upcoming, per staff, failed messages
- [ ] Test: walk-ins and rescheduling follow the slot rules

### F11 Blocked numbers and abuse limits
- [ ] BE: block, unblock, reject blocked numbers
- [ ] BE: limits per phone number and network address
- [ ] BE: cancelled and no-show count per number
- [ ] FE admin: blocked numbers screen, block from a booking, show upcoming bookings
- [ ] FE site: "Please call the salon to book"
- [ ] Test: blocked number cannot book in any number format

### F12 WhatsApp messages and reminders
- [ ] Owner: Meta Business account and phone number
- [ ] Owner: templates approved in English and Gujarati
- [ ] BE: sender, with a log-only mode when there are no keys
- [ ] BE: confirmation and cancellation to customer
- [ ] BE: new and cancelled booking alert to owner
- [ ] BE: reminders 2 hours and 30 minutes before, with retry
- [ ] BE: rescheduling moves the reminders
- [ ] FE admin: show failed messages
- [ ] Test: no duplicate, late or cancelled-booking reminders
- [ ] Check: real delivery to a phone

### F13 Offers
- [ ] BE: add, edit, start and end date, image
- [ ] FE admin: offers screen
- [ ] FE site: offers page and home section
- [ ] Test: expired offers are hidden

### F14 Website content and gallery
- [ ] BE: banner, about text, contact details, social links, gallery images
- [ ] FE admin: content and gallery screen
- [ ] FE site: home, gallery, about and contact pages
- [ ] Test: empty Gujarati text falls back to English

### F15 Testing and launch
- [ ] Test: full booking journey on a phone
- [ ] Check: security of admin access, uploads and customer data
- [ ] Check: a Gujarati reader reviews the text
- [ ] Owner: salon name, logo, photos, services, prices
- [ ] Owner: domain and hosting
- [ ] Launch: always-on backend, backups, live WhatsApp

## 6. API Map (planned)

| Endpoint | Used by FE | Feature |
|----------|-----------|---------|
| `GET /api/site` | All site pages | F05, F07, F13, F14 |
| `GET /api/slots` | Book | F08 |
| `POST /api/bookings` | Book | F08, F11, F12 |
| `GET /api/bookings/:token` | My booking | F09 |
| `POST /api/bookings/:token/cancel` | My booking | F09, F12 |
| `/api/admin/dashboard` | Dashboard | F10 |
| `/api/admin/bookings` | Bookings | F10 |
| `/api/admin/services` | Services | F05 |
| `/api/admin/staff` | Staff | F06 |
| `/api/admin/timings` | Timings | F07 |
| `/api/admin/blocked-numbers` | Blocked numbers | F11 |
| `/api/admin/offers` | Offers | F13 |
| `/api/admin/content` | Content and gallery | F14 |
| `/api/admin/uploads` | Any image field | F05, F06, F13, F14 |

## 7. Database Tables (planned)

| Tables | Feature |
|--------|---------|
| `services` | F05 |
| `staff`, `staff_services`, `staff_leaves` | F06 |
| `business_hours`, `holidays` | F07 |
| `bookings`, `booking_services` | F08 |
| `blocked_numbers` | F11 |
| `messages` | F12 |
| `offers` | F13 |
| `site_content`, `gallery_images` | F14 |

## 8. Waiting on the Owner

| Item | Needed for | Until then |
|------|-----------|------------|
| Spec approval | Starting the build | Nothing is built |
| Supabase project | F02 onward | Code can be written, not run against the database |
| WhatsApp account, number, templates | F12 | Messages are only logged |
| Salon name, logo, gents/ladies/unisex | F04, F15 | Placeholders, unisex |
| Domain and hosting | F15 | Runs on this computer |

Defaults: no online payment, no verification code at booking.

## 9. Not in This Version

Online payment, customer accounts, multiple branches, reviews, reports and billing.

## 10. How to Keep This File Updated

Update it in the same change as the work:
1. Set the feature to **In progress** when work starts.
2. Tick each task when it is built and checked.
3. Set **Done** only when every box in the feature is ticked.
4. For a new or changed feature, update its tasks, the API map and the tables.
5. Add a line to the change log and change the "Last updated" date.

## 11. Change Log

| Date | Change |
|------|--------|
| 2026-12-07 | Spec drafted: booking, WhatsApp reminders, admin panel |
| 2026-12-07 | Added design style, English and Gujarati, blocked numbers |
| 2026-12-07 | Switched to separate `FE/` and `BE/` with Supabase |
| 2026-12-07 | First commit pushed to GitHub |
| 2026-12-07 | Created this project plan and tracker |
