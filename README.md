# RBP × Rfam Visualization Tool

A minimalist, scientific web tool for exploring ENCORE RNA-binding proteins
(RBPs), the Rfam families their eCLIP peaks hit, and the underlying R2R
structure diagrams. Data comes from the read-only MySQL database `lncRNA_RBP_DB`
(see [`WEB_README.md`](WEB_README.md) for the schema and queries).

- **`backend/`** — Django JSON API (read-only, raw SQL, PyMySQL). Serves the
  structure files as static assets. See [`backend/README.md`](backend/README.md).
- **`frontend/`** — Vite + React + TypeScript single-page app (three pages:
  search → RBP → family), with an interactive Recharts donut.

## Pages

1. **Search** — a central search bar with autocomplete over every RBP that has hits.
2. **RBP** — name card + interactive peak-count donut (top), then one row per Rfam
   family showing the Rfam structure beside the RBP's peak structure and peak count.
3. **Family** — both structures enlarged, then a full table of that RBP × family's
   peaks (genome location, HOMER annotation, strand, model/seq ranges, E-value,
   transcript).

## Run it (two terminals)

Backend (port 8000):

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env        # then set DB credentials
.venv/bin/python manage.py runserver 8000
```

Frontend (port 5173, proxies `/api` and `/static` to the backend):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## Production

Build the SPA with `npm run build` (outputs `frontend/dist/`) and serve it plus
the API behind Apache + mod_wsgi — see the Apache section in
[`backend/README.md`](backend/README.md).
