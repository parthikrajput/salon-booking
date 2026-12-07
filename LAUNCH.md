# Going Live

Do these in order. Keys and passwords go only into the hosting settings or `.env` files, never into git or chat.

## 1. Before hosting

- Supabase, Authentication: turn off new user sign-ups.
- Admin panel: save Timings, then enter real services, staff and website content.
- Supabase plan: check whether it takes backups and whether it pauses an unused project. If there are no backups, choose a plan that has them or export the data regularly.
- Reset the database password if it was ever shared, and update `DATABASE_URL`.

## 2. Choose hosting

- **Backend:** a Node.js 22 host that **stays on**. Hosts that sleep when idle, or run code only per request, will miss reminders. Run **one** copy only.
- **Website:** any host that runs Next.js.
- **Domain:** for example `www.yoursalon.in` for the website and `api.yoursalon.in` for the backend. Both must use `https`.

## 3. Backend

Install from the project root, including development packages (the build needs them).

```bash
npm install
npm run build -w BE
npm start -w BE
```

Settings (names as in `BE/.env.example`):

| Setting | Value |
|---------|-------|
| `FE_ORIGIN` | the website address, for example `https://www.yoursalon.in` |
| `TRUST_PROXY` | usually `1`. If it is wrong, all visitors share one booking limit |
| `PORT` | as the host requires |
| `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | same as now |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `OWNER_WHATSAPP` | see [BE/WHATSAPP.md](BE/WHATSAPP.md) |

The database tables already exist. After a later schema change, run `npm run db:migrate -w BE`.

## 4. Website

Set these **before** building; they are fixed into the build.

| Setting | Value |
|---------|-------|
| `NEXT_PUBLIC_API_URL` | the backend address |
| `NEXT_PUBLIC_SUPABASE_URL` | the Supabase project address |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the public key only |

```bash
npm install
npm run build -w FE
npm start -w FE
```

## 5. Check on the live site, from a phone

1. Open the website in English and in Gujarati.
2. Book an appointment with your own number.
3. Confirm the WhatsApp message arrives and its link opens the booking.
4. See the booking in the admin dashboard, then cancel it from the link.
5. Book one about 3 hours ahead and wait for both reminders.
6. Log in to the admin panel and upload one photo.
