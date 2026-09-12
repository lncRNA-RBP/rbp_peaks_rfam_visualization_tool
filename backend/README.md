# Backend — RBP × Rfam API (Django)

Read-only JSON API over the externally managed MySQL database `lncRNA_RBP_DB`.
No ORM models and no migrations touch the RBP tables — every read is raw
parameterized SQL taken from [`../WEB_README.md`](../WEB_README.md).

## Setup

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env      # then edit credentials as needed
.venv/bin/python manage.py runserver 8000
```

Driver: **PyMySQL** (pure Python), installed as a `MySQLdb` shim in
[`config/__init__.py`](config/__init__.py), so Django's `mysql` backend works
without compiling `mysqlclient`.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Liveness + DB reachability (`{"ok": true}` or 503) |
| GET | `/api/rbps` | RBPs that have hits (search index) |
| GET | `/api/rbps/<rbp_name>` | Name card + families it hits (with structure files) |
| GET | `/api/rbps/<rbp_name>/families/<accession>` | Family summary + all peaks (`?limit`,`?offset`) |
| GET | `/static/structures/<filename>` | Structure `.svg`/`.sto` served as a static file |

Structure files live in [`static/structures/`](static/structures) and are served
by bare filename (whatever the DB stores). In dev, `runserver` serves them; in
production, `collectstatic` + Apache.

## Configuration (`.env`)

`DEBUG`, `SECRET_KEY`, `ALLOWED_HOSTS`, `DB_HOST`, `DB_PORT`, `DB_USER`,
`DB_PASSWORD`, `DB_NAME`, `FRONTEND_ORIGIN`. `.env` is git-ignored; never commit
credentials.

## Production — Apache + mod_wsgi

The project is WSGI-compatible via [`config/wsgi.py`](config/wsgi.py) (exposes
`application`). PyMySQL is pure Python, so no C-extension caveats. Paths are
resolved from `BASE_DIR`, not the CWD, so it runs regardless of Apache's working
directory. Recommended layout: Apache serves the built SPA and structures
statically; only `/api/*` goes to the WSGI app.

```apache
<VirtualHost *:80>
    ServerName rbp-rfam.example.edu

    # Django API via mod_wsgi in its own daemon process (venv on python-home)
    WSGIDaemonProcess rbprfam python-home=/srv/app/backend/.venv \
                      python-path=/srv/app/backend
    WSGIProcessGroup rbprfam
    WSGIApplicationGroup %{GLOBAL}
    WSGIScriptAlias /api /srv/app/backend/config/wsgi.py process-group=rbprfam

    # Static files (structure diagrams) served directly by Apache after
    # `manage.py collectstatic` gathers them into STATIC_ROOT.
    Alias /static /srv/app/backend/staticfiles
    <Directory /srv/app/backend/staticfiles>
        Require all granted
    </Directory>

    # Built React SPA (frontend/dist) with client-side routing fallback
    DocumentRoot /srv/app/frontend/dist
    <Directory /srv/app/frontend/dist>
        Require all granted
        FallbackResource /index.html
    </Directory>
</VirtualHost>
```

Notes:
- Set `DEBUG=False` and a real `SECRET_KEY`/`ALLOWED_HOSTS` in the server `.env`.
- Run `manage.py collectstatic` so `static/structures/` lands in `STATIC_ROOT`
  for Apache to serve; with `DEBUG=False` runserver no longer serves static.
- Same-origin deploy (SPA + API under one host) needs no CORS package.
