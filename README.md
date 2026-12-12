# Personal Dashboard

Dashboard dei progetti di Marco, aggiornabile via bot Telegram.

Stack: Next.js 14, TypeScript, Tailwind, Neon Postgres, Vercel.

## Database

- Schema: `db/schema.sql` (da eseguire una volta nel SQL Editor di Neon).
- Il database è raggiungibile solo lato server tramite `DATABASE_URL` (`src/lib/db.ts`).
- La pagina pubblica `/aziendali` legge solo la view `projects_aziendali_safe`.
- Le pagine `/personali` e `/tutti` richiedono il cookie impostato da `/private/[PRIVATE_PAGE_TOKEN]`.

## Variabili d'ambiente

Vedi `.env.example`.

## Sviluppo

```bash
npm install
npm run dev
```
