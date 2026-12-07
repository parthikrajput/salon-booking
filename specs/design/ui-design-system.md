# Spec: UI Design System for Website and Admin Panel

## Status
Implemented

## Type
Improvement

## Goal
Give the customer website and the admin panel one clean, professional and consistent design, worked out from what each user needs to do. Customers should book easily on a phone, and the salon should finish daily admin work quickly. The layout and visual style follow the owner's reference mockup ("Glamora Salon & Spa", shared in chat on 2026-12-07): near-black, gold and cream, large photos on the website, and a dark sidebar in the admin panel.

This spec replaces the Design section of `specs/salon/salon-booking-website.md`. Booking rules, languages, API and database stay as written there.

## Current State
- Colours, fonts and the classes `btn-primary`, `btn-dark`, `field`, `card`, `rule` are in `FE/src/app/globals.css`.
- Built screens: Home, Services, Contact (partly), admin Login, Services, Staff and Timings.
- Placeholders: Offers, Gallery, Book Appointment, admin Dashboard.
- Not built: My booking, admin Bookings, Offers, Content, Blocked numbers.

Problems found by reading the code:
- Form field and card borders are very faint (1.56:1 on `surface`). WCAG AA needs 3:1 for the edge of a form field.
- The brass focus outline is hard to see on light pages (2.22:1 on `ivory`, 3:1 needed).
- There is no defined type, spacing, radius or shadow scale, and no secondary or danger button.
- Admin edit forms open above the list. Pressing Edit on a lower item can look like nothing happened.
- Saving a service or staff member shows no success message.
- Closing a half-filled form loses the changes without a warning.
- Loading is plain text; empty and error states look different from page to page.
- Admin navigation wraps into several lines on a phone and lists unbuilt pages.
- The admin login setup message is written for a developer.

## Proposed Change

### UX process
Each step is reviewed before the next one starts.

| Step | Work | Output |
|------|------|--------|
| 1. Understand | Users, their goals and main tasks | Users and tasks below |
| 2. Structure | Pages, navigation and task flows | Structure and flows below |
| 3. Layout | Low-detail layout of each screen, phone first | Wireframes below |
| 4. Visual system | Colours, type, spacing, components, states | Design section below |
| 5. Preview | One page showing every token and component | Owner approves the look |
| 6. Apply | Move existing screens to the new components | Updated screens |
| 7. Check | Accessibility, phone layout, task walk-through | Findings fixed |

Steps 1 to 4 are agreed by approving this spec. Implementation stops after step 5 until the owner accepts the preview.

### Users and tasks
These are assumptions. No customer or salon staff has been interviewed yet.

| User | Situation | Main tasks | Needs |
|------|-----------|-----------|-------|
| Customer | On a phone, often new to the salon, English or Gujarati | See prices; book; view or cancel | Few steps, clear prices, large buttons |
| Salon owner or reception | At the counter, often interrupted, phone or computer | See today; add walk-in; change a booking; update services, staff, timings | Speed, clear status, no accidental loss |

### Principles
1. One main action on each screen.
2. Phone first, then larger screens.
3. Always show what is happening: loading, saved, failed.
4. Plain words. Errors say what to do next.
5. Never lose typed information without asking.
6. Decoration never competes with content.

### Structure
Customer navigation: Home, Services, About, Offers, Gallery, Contact, and a Book button that is always reachable. About and Contact become two pages.

Admin navigation, grouped:
- Daily: Dashboard, Bookings
- Salon: Services, Staff, Timings
- Website: Offers, Content
- Safety: Blocked numbers

Pages appear in the navigation only when they are built.

### Main flows
- Book: services > staff > date and time > name and number > review > confirmed. Back keeps earlier choices. A taken slot returns to date and time with the next free times.
- Manage a booking: private link > details > cancel > confirm > cancelled.
- Admin edit: list > panel opens with the form > save > success message, list updated.
- Admin destructive action: action > dialog naming what will be affected > confirm.

### Follow the reference mockup
Where this section and the wireframes below disagree, this section wins.

| Screen | Layout |
|--------|--------|
| Header | Logo mark and name, links, gold Book button, on near-black |
| Home | Dark photo hero with one Book button; three highlights; service photo cards |
| Services | Photo banner; grid of cards (photo, name, price, time, Book); offer banner |
| Booking | Computer: services on the left, calendar and time buttons on the right, one confirm button. Phone: the same parts as steps. Staff choice, name and number stay |
| About | Text and points beside a large photo |
| Offers | Photo banner; one large offer, then smaller offer cards |
| Contact | Photo banner; phone, address and map link beside opening hours |
| Admin login | Split screen: brand picture on the left, form on the right |
| Admin shell | Near-black sidebar with icons and gold active item; light top bar with page title and log out |
| Dashboard | Four count cards, then today's bookings with upcoming ones beside them |
| Admin lists | White card holding a table with status badges and actions; cards on a phone |
| Timings | Business hours card in the style of the mockup's Settings screen |

Shown in the mockup but **not included**, because the product does not have them:
- Customer login and register (customers have no accounts)
- Revenue, reports, analytics and charts
- Customers page, general Settings page, admin search and notifications
- Contact message form and embedded map (a map link is used)
- Ratings and client counts, unless the owner gives real figures

The mockup's photos, names, prices and figures are examples and are not copied. Until the owner gives photos, plain placeholders are shown. Gallery, the language switch and the private booking link stay, although the mockup does not show them.

### Scope
- Applied now: tokens, components, site header and footer, admin layout, and all built screens.
- Designed now, built in their own phases: booking, My booking, Dashboard, Bookings, Offers, Gallery, Content, Blocked numbers.
- No change to behaviour, API or database. No new dependency.
- Not included: dark mode, photography. The logo is a simple lotus line mark in code with the salon name, not a finished brand design.

## Affected Files
New:
- `FE/src/components/ui/` - shared parts: `Field`, `SelectField`, `TextAreaField`, `Alert`, `Badge`, `EmptyState`, `Skeleton`, `Dialog`, `SidePanel`, `Icon`. Button styles stay as classes in `globals.css`
- `FE/src/app/design/page.tsx` - preview page, not available in production; shows the mockup layouts for header, home, services, booking, admin shell, dashboard and list
- `FE/src/components/Logo.tsx` - logo mark and name
- `FE/src/app/(site)/about/` - About page

Modified:
- `FE/src/app/globals.css`, `FE/src/app/layout.tsx`
- `FE/src/app/(site)/` - layout, home, services, contact, placeholder pages
- `FE/src/app/admin/` - login, panel layout, dashboard, services, staff, timings
- `FE/src/components/` - `SiteHeader`, `SiteFooter`, `LanguageSwitch`, `OpeningHours`, `ComingSoon`
- `FE/src/components/admin/` - `PageHeading`, `PhotoField`; `Field` moves to `ui/`
- `FE/src/lib/i18n.ts` - only if new customer text is needed, in both languages
- `FE/tests/design.test.ts`
- `specs/salon/salon-booking-website.md` - Design section points to this spec
- `PROJECT.md`, `specs/INDEX.md`

## Design

### Style
Premium, following the reference mockup. The existing colours and fonts already match it and stay. The barber double line is removed. Deep red is used only for errors, closed days and destructive actions. Gold is never used for small text on light backgrounds (`brass-deep` is used there).

- Website: warm ivory, serif headings, large photos, generous space.
- Admin: near-black sidebar, neutral light content area, white cards, sans-serif, compact.

### Colours

| Token | Value | Use |
|-------|-------|-----|
| `charcoal` | `#141210` | Text, header, dark buttons |
| `ink-soft` | `#575046` | Secondary text |
| `ivory` | `#f7f2e8` | Website background |
| `surface` | `#fffdf8` | Website cards and fields |
| `brass` | `#c3a05a` | Main website button, accent on dark |
| `brass-deep` | `#76581f` | Accent text and focus outline on light |
| `line` | `#d9ccb0` | Dividers and card edges only |
| `line-strong` (new) | `#8a7d62` | Form field and secondary button edges |
| `admin-bg` (new) | `#f6f5f2` | Admin background |
| `barber` | `#8c1c24` | Errors and destructive actions |

Status colours (new), text on soft background:

| Status | Text | Background | Use |
|--------|------|-----------|-----|
| Success | `#1e6b43` | `#e6f2ea` | Saved, confirmed, completed |
| Warning | `#8a5300` | `#fbf0da` | Not saved yet, no-show |
| Danger | `#8c1c24` | `#f9e9ea` | Failed, cancelled, blocked |
| Info | `#1f5a85` | `#e5eff7` | Upcoming, notices |

Status is always written in words too, never shown by colour alone. The focus outline is `brass-deep` on light backgrounds and `brass` on dark ones.

### Type
- Fonts stay: Playfair Display and Inter; Noto Serif Gujarati and Noto Sans Gujarati.
- Sizes (px): 12, 14, 16, 18, 20, 24, 32, 48. Body and form fields are at least 16.
- Weights: 400, 500, 600.
- Gujarati: taller line height, no added letter spacing.

### Space and shape
- Spacing steps (px): 4, 8, 12, 16, 24, 32, 48, 64.
- Corner radius: 6 for controls, 10 for cards, full for badges.
- Shadow: one soft level for cards, one stronger for dialogs and panels.
- Touch targets at least 44 by 44.
- Movement: 150 to 200 ms, turned off when the user asks for reduced motion.
- Breakpoints: Tailwind defaults. Content width 1152 on the website, 1024 for admin forms.

### Components

| Component | Variants and states |
|-----------|--------------------|
| Button | primary, dark, secondary, danger, text; hover, focus, disabled, busy |
| Field, select, text area | label above, optional hint, error below the field |
| Checkbox, radio, switch | whole row is clickable |
| Card | plain, clickable, selected |
| Badge | success, warning, danger, info, neutral |
| Alert | the four status types, with a retry action where useful |
| Dialog | confirm a destructive action; Escape closes, focus returns |
| Side panel | admin add and edit; full screen on a phone |
| List and table | rows on a phone, table on a computer |
| Empty state | what is missing and the button to add it |
| Skeleton | shown while loading |
| Stepper | booking progress, "Step 2 of 5" |

Dialog and side panel use the native `<dialog>` element.

### Wireframes: website (phone)

```
HOME                      SERVICES                  BOOK (each step)
+---------------------+   +---------------------+   +---------------------+
| Logo      ગુ   Menu |   | Logo      ગુ   Menu |   | < Back   Step 2 of 5|
+---------------------+   | Services            |   | Choose your stylist |
| Photo               |   | [Hair][Beard][Skin] |   |  ( ) Any available  |
| Headline            |   |  Haircut      ₹200  |   |  ( ) Name  [photo]  |
| [ Book Appointment ]|   |  30 min             |   |  ( ) Name  [photo]  |
| Popular services    |   |  Beard trim   ₹100  |   |                     |
| Why us (3 points)   |   |  15 min             |   +---------------------+
| Opening hours       |   +---------------------+   | 2 services · ₹300   |
+---------------------+   | [ Book Appointment ]|   | [    Continue     ] |
| Footer              |   +---------------------+   +---------------------+
+---------------------+
```

- The bottom action bar stays visible while scrolling.
- Date and time: a row of dates, then time buttons grouped Morning, Afternoon, Evening.
- Review step lists services, staff, date, time, price and "Pay at the salon".
- Content that has no data or no built feature behind it is hidden, not faked.

### Wireframes: admin

```
COMPUTER                                    PHONE
+----------+----------------------------+   +---------------------+
| Salon    | Services      [Add service]|   | Menu   Services  [+]|
| Daily    | [Search]                   |   +---------------------+
|  Dash    | Name     Price Time Status |   | Haircut      Shown  |
|  Booking | Haircut  ₹200  30   Shown  |   | ₹200 · 30 min  Edit |
| Salon    | Beard    ₹100  15   Hidden |   +---------------------+
|  Services|                            |   | Beard       Hidden  |
|  Staff   |       edit opens a panel   |   | ₹100 · 15 min  Edit |
|  Timings |       on the right >       |   +---------------------+
| Log out  |                            |
+----------+----------------------------+
```

- Dashboard: four counts at the top (today, upcoming, completed, failed messages), then today's bookings by time.
- Bookings: filters for date, staff and status; each row shows time, customer, services, staff and status.
- Timings: one row per weekday, with "Copy to all days"; Save stays visible.

### Words
- Buttons say the action: "Save service", not "OK".
- Success: "Service saved." Error: what went wrong and what to do.
- Empty: "No services yet. Add your first service."
- Customer text exists in English and Gujarati. Admin text is English only.

### Accessibility and checks
- WCAG 2.1 AA: text contrast 4.5:1, edges and focus 3:1.
- Everything works with a keyboard; every field has a label; errors are announced.
- No sideways scrolling at 320 px wide; usable at 200% zoom.
- Test: contrast of every colour pair above, extending `FE/tests/design.test.ts`.
- Walk-through on a phone: find a price; add, edit and hide a service; add staff leave; change timings.

## Risks
- Moving existing admin forms into a side panel could break saving or validation. Re-test add and edit for services, staff and timings.
- Longer Gujarati text can break buttons and navigation. Check every customer page in both languages.
- The users and tasks are assumptions and may be wrong.
- Wireframes for unbuilt screens may need change when those features are built.
- Frontend code is not yet committed, so commit it before starting, to make the change easy to review and undo.
- This Next.js version differs from older ones; read its guides in `node_modules/next/dist/docs/` first.

## Open Questions
Each has a default that applies if nothing else is said.
1. Keep the current brand colours (charcoal, ivory, brass)? Default: yes.
2. Is "Glamora Salon & Spa" your real salon name? Default: no, keep the current placeholder name.
3. Gents, ladies or unisex? Default: unisex.
4. Should the design be drawn in Figma first? Default: no, the preview page is used for approval.
5. Admin panel in dark mode? Default: no.

## Change Request History
- 2026-12-07: follow the layout and style of the reference mockup. Reason: the owner did not take the first preview as the final look. Requested by the owner.

## Implementation Notes
- 2026-12-07: owner accepted the preview; the design is applied to all built website and admin screens, including booking, dashboard, bookings, offers, content and blocked numbers. No API or database change.
- Shared parts added: `Banner`, `Photo`, `ServiceCard`, `DatePicker`, and for admin `DataList`, `EditorPanel`, `LoadState`, `useUnsavedWarning`. The preview stays at `/design`.
- Differences from the text above: bookings are shown as cards with status badges, not a table; the customer's cancel confirmation stays on the page, not in a dialog; services are grouped under category headings, with no category buttons; the calendar shows the next 30 days without month arrows; "Copy to all days" copies Monday; a service's Book button does not preselect it.
- The unsaved-change warning on Timings and Website content covers links, reload and closing the tab, not the browser Back button or Log out.
- Checked in Chrome at 320 to 1280 px in both languages. Admin screens were checked with fake data. Not checked: real phone, screen reader, browser zoom, a Gujarati reader.
