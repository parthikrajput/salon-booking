# Salon Booking: Project Plan and Progress

The one place to review the structure, features, progress and remaining work for the whole project.
Detailed rules are in the [spec](specs/salon/salon-booking-website.md). If the two disagree, the spec wins and this file must be corrected.

**Last updated:** 2026-12-07

## 1. Where We Are

- **Stage:** Phases 1 to 5 are built and the new design is applied. WhatsApp messages are only logged until the owner connects a Meta account ([setup](BE/WHATSAPP.md)).
- **Spec status:** Approved.
- **Next step:** Phase 6 is under way. Left: walk-through on a real phone, Gujarati review, owner details, [going live](LAUNCH.md). WhatsApp setup at Meta can run alongside.
- **Tests:** database and API in `BE/tests/`, design and language in `FE/tests/`.

## 2. Progress at a Glance

Status is one of: **Pending**, **In progress**, **Done**, **Blocked**.

| ID | Feature | Phase | Status |
|----|---------|-------|--------|
| F01 | Project setup | 1 | Done |
| F02 | Database | 1 | Done |
| F03 | Admin login | 1 | Done |
| F04 | Design system and languages | 1 | Done |
| F05 | Services management | 2 | Done |
| F06 | Staff management | 2 | Done |
| F07 | Opening hours and holidays | 2 | Done |
| F08 | Slots and booking | 3 | Done |
| F09 | View and cancel booking | 3 | Done |
| F10 | Admin bookings and dashboard | 3 | Done |
| F11 | Blocked numbers and abuse limits | 3 | Done |
| F12 | WhatsApp messages and reminders | 4 | In progress |
| F13 | Offers | 5 | Done |
| F14 | Website content and gallery | 5 | Done |
| F15 | Testing and launch | 6 | In progress |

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

**Exists now:** setup, design, language switch, admin login, database, services, staff, timings, photo upload, booking, admin bookings, dashboard, blocked numbers, WhatsApp messages and reminders, offers, website content, gallery.
**Placeholders:** salon name and banner wording show standard text until the owner enters them.

```
salon-booking/
  package.json            npm workspaces, one shared node_modules
  PROJECT.md              this file
  specs/                  detailed rules
  FE/
    src/app/(site)/       home, services, about, offers, gallery, contact, book, my booking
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
- [x] FE: Next.js, TypeScript, Tailwind CSS
- [x] BE: Express, TypeScript, test runner
- [x] FE and BE: `.env.example` files
- [x] README: how to install and run

### F02 Database
- [x] Owner: create the Supabase project
- [x] DB: all tables (section 7)
- [x] DB: constraint against overlapping bookings
- [x] DB: Row Level Security on every table
- [x] DB: sample data
- [x] DB: run migrations on the Supabase project
- [x] Test: two overlapping bookings are rejected

### F03 Admin login
- [x] DB: admin account in Supabase Auth (`create-admin` script is ready)
- [x] Check: log in against the real Supabase project
- [x] BE: check the session on every admin request
- [x] FE: login, logout, protected admin pages
- [x] Test: admin requests without a session are rejected

### F04 Design system and languages
- [x] FE: colours, fonts, buttons, form fields (Luxury, Minimal, Barber)
- [x] FE: header, footer, mobile menu, admin layout
- [x] FE: English and Gujarati switch, English by default
- [x] Check: contrast, and layout on a phone
- [x] FE: new design system preview at `/design` ([spec](specs/design/ui-design-system.md))
- [x] Owner: approve the changed design spec (follows the reference mockup)
- [x] FE: update the preview to the mockup layout
- [x] Owner: accept the new look
- [x] FE: apply the new design to the built screens
- [x] Check: accessibility, phone layout and task walk-through

### F05 Services management
- [x] BE: add, edit, hide services; photo upload
- [x] FE admin: services screen
- [x] FE site: services and prices page
- [x] Test: hidden services are not shown on the website

### F06 Staff management
- [x] BE: add, edit, disable staff; services they do; weekly off; leave
- [x] FE admin: staff screen
- [x] Test: staff input checks, disabling, and no staff details on the public site

### F07 Opening hours and holidays
- [x] BE: hours per weekday, closed days, holidays
- [x] FE admin: timings screen
- [x] FE site: show opening hours
- [x] Test: closing time must be after opening time

### F08 Slots and booking
- [x] BE: free slots from duration, hours, holidays, leave and bookings
- [x] BE: "Any available" staff choice
- [x] BE: create booking safely when two people pick one slot
- [x] FE site: steps for services, staff, date and time, name and number, confirm
- [x] FE site: messages for no free slot and slot just taken
- [x] Test: slot rules and double booking
- [x] Test: hidden services and disabled staff cannot be booked

### F09 View and cancel booking
- [x] BE: read and cancel a booking by private link
- [x] FE site: my booking page with cancel
- [x] Test: cancelled slot becomes free; a wrong link shows nothing

### F10 Admin bookings and dashboard
- [x] BE: list, filter, walk-in booking, reschedule, cancel, completed, no-show
- [x] BE: dashboard totals
- [x] FE admin: bookings screen
- [x] FE admin: dashboard with today, upcoming, per staff, failed messages
- [x] Test: walk-ins and rescheduling follow the slot rules

### F11 Blocked numbers and abuse limits
- [x] BE: block, unblock, reject blocked numbers
- [x] BE: limits per phone number and network address
- [x] BE: cancelled and no-show count per number
- [x] FE admin: blocked numbers screen, block from a booking, show upcoming bookings
- [x] FE site: "Please call the salon to book"
- [x] Test: blocked number cannot book in any number format

### F12 WhatsApp messages and reminders
- [ ] Owner: Meta Business account and phone number
- [ ] Owner: templates approved in English and Gujarati
- [x] BE: sender, with a log-only mode when there are no keys
- [x] BE: confirmation and cancellation to customer
- [x] BE: new and cancelled booking alert to owner
- [x] BE: reminders 2 hours and 30 minutes before, with retry
- [x] BE: rescheduling moves the reminders
- [x] FE admin: show failed messages
- [x] Test: no duplicate, late or cancelled-booking reminders
- [ ] Check: real delivery to a phone

### F13 Offers
- [x] BE: add, edit, start and end date, image
- [x] FE admin: offers screen
- [x] FE site: offers page and home section
- [x] Test: expired offers are hidden

### F14 Website content and gallery
- [x] BE: banner, about text, contact details, social links, gallery images
- [x] FE admin: content and gallery screen
- [x] FE site: home, gallery, about and contact pages
- [x] Test: empty Gujarati text falls back to English

### F15 Testing and launch
- [ ] Test: full booking journey on a phone
- [x] Test: many simultaneous bookings on the real Supabase database
- [x] Check: security of admin access, uploads and customer data (public sign-ups still to be turned off, section 8)
- [ ] Check: a Gujarati reader reviews the text
- [ ] Owner: salon name, logo, photos, services, prices
- [ ] Owner: domain and hosting
- [ ] Launch: always-on backend, backups, live WhatsApp ([steps](LAUNCH.md))

## 6. API Map

| Endpoint | Used by FE | Feature |
|----------|-----------|---------|
| `GET /api/site` | All customer pages | F05, F06, F07, F13, F14 |
| `GET /api/slots` | Book | F08 |
| `POST /api/bookings` | Book | F08, F11, F12 |
| `GET /api/bookings/:token` | My booking | F09 |
| `POST /api/bookings/:token/cancel` | My booking | F09, F12 |
| `/api/admin/dashboard` | Dashboard | F10 |
| `/api/admin/bookings` (and `/:id/status`, `/:id/time`) | Bookings, dashboard | F10 |
| `/api/admin/slots` | Add and reschedule booking | F10 |
| `/api/admin/services` | Services | F05 |
| `/api/admin/staff` | Staff | F06 |
| `/api/admin/timings` | Timings | F07 |
| `/api/admin/blocked-numbers` | Blocked numbers | F11 |
| `/api/admin/offers` (and `/:id`) | Offers | F13 |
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
| Turn off public sign-ups in Supabase | F03 | Strangers can create accounts, though without admin access |
| WhatsApp account, number, templates, owner alert number ([setup](BE/WHATSAPP.md)) | F12 | Messages are only logged |
| Salon name, logo, gents/ladies/unisex | F04, F15 | Placeholders, unisex |
| Domain and hosting | F15 | Runs on this computer |
| Remove Prisma, or switch to it | F02 | Drizzle is used; tables were created with it |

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
| 2026-12-07 | Spec approved; built Phase 1 (setup, database schema, admin login, design, languages) |
| 2026-12-07 | Added Prisma 7 (initialised, not used yet) and Supabase agent skills. Database code still uses Drizzle |
| 2026-12-07 | Fixed: a wrong Supabase URL crashed the admin page; both apps now explain the setting to fix |
| 2026-12-07 | Created the tables on Supabase and checked them; app accepts the database password and project URL as copied |
| 2026-12-07 | Drafted the [UI design system spec](specs/design/ui-design-system.md) for website and admin panel; not built yet |
| 2026-12-07 | Built Phase 2: services, staff, opening hours, holidays, photo upload |
| 2026-12-07 | Approved the UI design system; built its preview page for the owner to accept |
| 2026-12-07 | Design spec changed to follow the owner's reference mockup; back to Draft |
| 2026-12-07 | Changed design approved; preview rebuilt in the mockup layout for the owner to accept |
| 2026-12-07 | Built Phase 3: booking, private cancel link, admin bookings, dashboard, blocked numbers and booking limits. The new booking screens use the current design |
| 2026-12-07 | Built Phase 4: confirmation, reminders, cancellation and owner messages, failed message list. Log-only until Meta is connected |
| 2026-12-07 | Built Phase 5: offers, website content, logo and gallery. The new screens use the current design |
| 2026-12-07 | Started Phase 6: simultaneous bookings and security checked on Supabase; made simultaneous bookings faster; kept customer details out of error logs; added [launch steps](LAUNCH.md) |
| 2026-12-07 | Owner accepted the new look; applied it to the website and admin panel |
