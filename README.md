# 📚 Digital Library

> A modern online library for higher‑education students in Uzbekistan.
> Sign in with your **HEMIS** student account, browse the catalog by genre, read and download books, all in Uzbek, Russian or English.

<p align="center">
  <img alt="Django" src="https://img.shields.io/badge/Django-5.1-092E20?logo=django&logoColor=white">
  <img alt="DRF" src="https://img.shields.io/badge/DRF-JWT-a30000?logo=django&logoColor=white">
  <img alt="React" src="https://img.shields.io/badge/React-18-20232a?logo=react&logoColor=61DAFB">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white">
  <img alt="nginx" src="https://img.shields.io/badge/nginx-+gunicorn-009639?logo=nginx&logoColor=white">
</p>

---

## 📸 Screenshots

### Home page
![Home page](docs/screenshots/dash1.jpg)

### Interactive services & statistics
![Services and statistics](docs/screenshots/dash2.jpg)

### Student login (HEMIS)
![HEMIS student login](docs/screenshots/login.jpg)

---

## ✨ Features

- 🎓 **HEMIS single sign‑on** — students pick their university from **200+ institutions** and log in with their own HEMIS student cabinet credentials; their profile (faculty, group, specialty, course…) is imported automatically.
- 📖 **Public catalog** — books grouped by genre, full‑text search, favorites, in‑browser reading and downloads.
- 🌐 **Trilingual UI** — Uzbek, Russian and English.
- 🛠️ **Admin panel** — manage books, genres, CMS pages, contact info, staff users and activity logs, with role‑based access.
- 🔐 **Roles** — `USER` · `KUTUBXONACHI` (librarian) · `ADMIN` · `SUPER_ADMIN` · `DEVELOPER`. Staff sign in only through `/admin/`, students only through the public site.

---

## 🧱 Architecture

Three independent parts, each on its own address:

| Address (example) | What | Served by |
|---|---|---|
| `library.example.com` | Public site (React SPA) | nginx static — `frontend/dist` |
| `library.example.com/admin/` | Admin panel (React SPA) | nginx static — `admin/dist` (`vite base=/admin/`) |
| `api.library.example.com` | REST API + `/media/`, `/static/`, `/django-admin/` | gunicorn `127.0.0.1:1014` behind nginx |

```
browser ──HTTPS──▶ Caddy (edge, TLS) ──HTTP:80──▶ nginx ──▶ gunicorn (Django/DRF)
```

TLS is terminated at the edge (Caddy); the nginx vhosts here listen on port **80** only and trust `X‑Forwarded‑*`.

**Tech stack:** Django 5 · Django REST Framework · SimpleJWT · SQLite · React 18 · Vite · nginx · gunicorn · PM2.

---

## 🚀 Quick start (local development)

```bash
# 1) Backend (http://127.0.0.1:1014)
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # then fill in the secrets
python manage.py migrate
python manage.py sync_universities   # import the HEMIS university list
python manage.py runserver 127.0.0.1:1014

# 2) Public site (http://localhost:1015)
cd frontend && npm install && npm run dev

# 3) Admin panel (http://localhost:1016/admin/)
cd admin && npm install && npm run dev
```

In development `VITE_API_BASE_URL=/api`, so requests stay relative and the Vite dev proxy forwards them to the backend.

### First admin account

```bash
cd backend
python manage.py createsuperuser        # gets the DEVELOPER role; sign in at /admin/
# or, for a throw-away local database only (requires DJANGO_DEBUG=1):
python manage.py seed_demo_data         # demo books + demo staff users with known passwords
```

---

## ⚙️ Configuration (`backend/.env`)

Copy `backend/.env.example` to `backend/.env`. Never commit the filled-in file.

| Variable | Required | Notes |
|---|---|---|
| `DJANGO_SECRET_KEY` | yes (prod) | `python -c "import secrets;print(secrets.token_urlsafe(64))"`; the app refuses to start without it when `DJANGO_DEBUG=0` |
| `DJANGO_DEBUG` | | `0` in production, `1` for local development |
| `DJANGO_ALLOWED_HOSTS` | yes | comma separated, e.g. `api.library.example.com` |
| `FRONTEND_URL`, `ADMIN_URL`, `API_PUBLIC_URL` | yes | public addresses of the two SPAs and the API |
| `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` | yes | explicit origins; keep `CORS_ALLOW_ALL_ORIGINS=0` |
| `JWT_ACCESS_MINUTES`, `JWT_REFRESH_DAYS` | | token lifetimes (default 60 min / 7 days) |
| `EMAIL_BACKEND`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL` | for password reset | SMTP settings; the default backend only prints mail to the console |
| `HEMIS_API_BASE_URL`, `HEMIS_TIMEOUT` | | fallback HEMIS API and request timeout |
| `HEMIS_UNIVERSITIES_SOURCE_URL` | | source used by `sync_universities` |
| `SQLITE_NAME` | | database file name (default `db.sqlite3`) |
| `GUNICORN_BIND`, `GUNICORN_WORKERS`, `LOG_LEVEL` | | process settings |

The SPAs read `VITE_API_BASE_URL` (and `VITE_DEV_API_PROXY` in development) from `frontend/.env.*` and `admin/.env.*`; these hold public URLs only.

---

## 📦 Production deploy

```bash
# set your own domain in admin/.env.production, frontend/.env.production and backend/.env first
LIBRARY_DOMAIN=library.example.com ./deploy.sh   # migrate → collectstatic → build both SPAs → restart API → reload nginx → smoke test
DEPLOY_INSTALL=1 ./deploy.sh                      # also refresh npm / pip dependencies
```

The backend runs under PM2 (`ecosystem.config.cjs`, process `bsm_library_backend`); the two SPAs are pre‑built and served by nginx as static files.

---

## 🗂️ Project structure

```
.
├── backend/      # Django + DRF API (accounts, catalog)
├── frontend/     # Public React SPA  → library.example.com
├── admin/        # Admin React SPA   → library.example.com/admin/
├── docs/         # Screenshots and docs
├── deploy.sh     # One‑shot production deploy
└── ecosystem.config.cjs   # PM2 process definition
```

---

## 🔑 HEMIS integration

The university directory behind [hemis.uz/universities](https://hemis.uz/universities) is synced into the local `University` table:

```bash
python manage.py sync_universities            # refresh the list
python manage.py sync_universities --dry-run  # preview without writing
```

On the login page a student selects an institution, then enters their ID and password; the backend authenticates against that university's `https://<student_link>/rest` HEMIS API and provisions the library account from the returned profile.

---

<p align="center"><sub>Built by <a href="https://github.com/bsmpy">BSM.py</a></sub></p>
