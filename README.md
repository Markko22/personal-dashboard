# Personal Dashboard

Dashboard dei progetti di Marco, aggiornabile via bot Telegram.

Stack: Next.js 14, TypeScript, Tailwind, Neon Postgres, Vercel.

## Database

- Schema: `db/schema.sql` (da eseguire una volta nel SQL Editor di Neon).
- Il database è raggiungibile solo lato server tramite `DATABASE_URL` (`src/lib/db.ts`).
- Un'unica pagina pubblica `/` mostra tutti i progetti, con filtro Tutti / Aziendali / Personali.

## Variabili d'ambiente

Vedi `.env.example`.

## Sviluppo

```bash
npm install
npm run dev
```
