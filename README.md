# salon-booking

Salon website with appointment booking, WhatsApp reminders and an admin panel.

Project plan and progress: [PROJECT.md](PROJECT.md). Going live: [LAUNCH.md](LAUNCH.md).

## Requirements

Node.js 22 or newer, and a Supabase project.

## Install

Run in the project root. Both apps share one `node_modules`.

```bash
npm install
```

## Set up

1. Copy `BE/.env.example` to `BE/.env` and fill it in.
   - `DATABASE_URL`: Supabase "Connect" button, connection string (pooler).
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`: Project Settings, API. The service role (secret) key must stay private.
2. Copy `FE/.env.example` to `FE/.env.local` and fill it in. Use only the anon (publishable) key here.
3. Create the tables, add sample data and create the admin login:

```bash
npm run db:migrate -w BE
npm run db:seed -w BE
npm run create-admin -w BE
```

In Supabase, turn off public sign-ups under Authentication. Only accounts made by `create-admin` can use the admin panel.

WhatsApp messages are only logged until you follow [BE/WHATSAPP.md](BE/WHATSAPP.md).

## Run

Use two terminals.

```bash
npm run dev:be   # API on http://localhost:4000
npm run dev:fe   # website on http://localhost:3000, admin on /admin
```

The website opens without Supabase keys, but admin login stays off.

## Check

```bash
npm test
npm run typecheck
npm run build
```
