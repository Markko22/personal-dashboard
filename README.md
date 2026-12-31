# Personal Dashboard

Dashboard dei progetti di Marco, aggiornabile via bot Telegram.

Stack: Next.js 14, TypeScript, Tailwind, Neon Postgres, Vercel.

## Database

- Schema: `db/schema.sql` (da eseguire una volta nel SQL Editor di Neon).
- Il database è raggiungibile solo lato server tramite `DATABASE_URL` (`src/lib/db.ts`).
- Migrazioni: `db/migrations/`, da eseguire in ordine di data dopo lo schema.
- Il repository è pubblico: i dati dei progetti non vanno mai committati.

## Pagine

- `/`: profilo, contatti e priorità.
- `/progetti`: tutti i progetti per contenitore, con ricerca e filtri.
- `/progetti/[codice]`: scheda del progetto.
- `/progetti/[codice]/modifica`: modifica di testi, stato, priorità, voti e dati, solo dopo l'accesso.
- `/revisione`: avanzamento della revisione, solo dopo l'accesso.
- `/archivio`: idee chiuse, solo dopo l'accesso.
- `/accedi`: accesso con password. Mostra i progetti privati e l'interruttore Pubblico/Privato.

Note private, repository e database vengono inviati al browser solo dopo l'accesso.

## Variabili d'ambiente

Vedi `.env.example`.

## Sviluppo

```bash
npm install
npm run dev
```
