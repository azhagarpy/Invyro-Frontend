# Invyro

React + Vite frontend for the invoicing app, with a separate Express + SQLite backend in [`backend/`](backend/README.md).

## Local Development

```bash
npm install
npm run dev:backend
npm run dev:frontend
```

Run the backend and frontend in two separate terminals.

Optional: run both together with:

```bash
npm run dev:full
```

## Production Build

```bash
npm run build
```

## Vercel Deployment

This repository can be deployed to Vercel as the frontend, but the backend must run somewhere with persistent storage.

Set these environment variables in Vercel:

- `VITE_API_BASE_URL` to the public API base, for example `https://api.example.com/api`

Make sure the backend allows your Vercel domain in `CORS_ORIGIN`.

The included [`vercel.json`](vercel.json) keeps React Router routes working on refresh by sending unknown paths to `index.html`.

## Backend Notes

The backend uses SQLite, so it is not a good fit for Vercel serverless functions without a storage redesign.
For a full production setup, deploy the frontend on Vercel and host the backend on a separate Node service or platform with persistent disk/database support.

## Switching the Backend Database

The backend currently uses SQLite. For guidance on migrating to MySQL or Postgres, see `backend/README.md` (Database section).
