"""Django settings for the RBP x Rfam visualization API.

Read-only JSON API over an externally managed MySQL database. No ORM models,
no migrations against the RBP tables -- all reads use raw parameterized SQL.
"""
from pathlib import Path

from dotenv import load_dotenv
import os

BASE_DIR = Path(__file__).resolve().parent.parent

# Load backend/.env if present.
load_dotenv(BASE_DIR / ".env")


def env_bool(name: str, default: bool = False) -> bool:
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


def env_list(name: str, default: str = "") -> list[str]:
    return [x.strip() for x in os.getenv(name, default).split(",") if x.strip()]


# Accept DJANGO_SECRET_KEY too, so the shared Upsun variable set (which names it
# that way) works without a rename.
SECRET_KEY = os.getenv("SECRET_KEY") or os.getenv("DJANGO_SECRET_KEY", "dev-only-change-me")
DEBUG = env_bool("DEBUG", True)
ALLOWED_HOSTS = env_list("ALLOWED_HOSTS", "localhost,127.0.0.1")

FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")

INSTALLED_APPS = [
    "django.contrib.staticfiles",
    "api",
]

MIDDLEWARE = [
    "django.middleware.common.CommonMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": False,
        "OPTIONS": {"context_processors": []},
    }
]

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.mysql",
        "NAME": os.getenv("DB_NAME", "lncRNA_RBP_DB"),
        # DB_USER/DB_PASSWORD for local dev; DJANGO_USERNAME/DJANGO_PASSWORD are
        # the shared Upsun variable names (same as the DESIRE db-tunnel project).
        "USER": os.getenv("DB_USER") or os.getenv("DJANGO_USERNAME", ""),
        "PASSWORD": os.getenv("DB_PASSWORD") or os.getenv("DJANGO_PASSWORD", ""),
        "HOST": os.getenv("DB_HOST", "127.0.0.1"),
        "PORT": os.getenv("DB_PORT", "3306"),
        "OPTIONS": {
            "charset": "utf8mb4",
            # Fail fast (and clearly) if the campus DB is unreachable, instead
            # of hanging on the default OS connect timeout.
            "connect_timeout": int(os.getenv("DB_CONNECT_TIMEOUT", "10")),
        },
        # Reuse the connection across requests to avoid reconnecting (and
        # re-timing-out) on every call to a remote DB.
        "CONN_MAX_AGE": int(os.getenv("DB_CONN_MAX_AGE", "60")),
        # Externally managed; never let Django write or migrate these tables.
        "TEST": {"MIRROR": "default"},
    }
}

# When running on Upsun, the external apollo2 MySQL is not directly reachable, so
# a local Chisel client exposes it on CHISEL_UPSUN_HOST:CHISEL_UPSUN_PORT inside
# the container. Point every DB alias at that tunnel. PLATFORM_APPLICATION is set
# only in the deployed container, so local runs keep the direct host. The extra
# CHISEL_UPSUN_HOST guard avoids a KeyError during the build hook (collectstatic),
# where the runtime-only chisel vars are not yet present.
if os.getenv("PLATFORM_APPLICATION") and os.getenv("CHISEL_UPSUN_HOST"):
    for alias in DATABASES:
        DATABASES[alias]["HOST"] = os.environ["CHISEL_UPSUN_HOST"]
        DATABASES[alias]["PORT"] = os.environ.get("CHISEL_UPSUN_PORT", "3306")

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
USE_TZ = True
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"

# Static files. Structure diagrams (.svg) and alignments (.sto) live in the
# repo-root `structures/` tree, laid out by RBP:
#   structures/families/<accession>.svg        -- one Rfam diagram per family
#   structures/<RBP>/peak_structures/<file>     -- per-RBP peak R2R diagrams
#   structures/<RBP>/sto/<file>                 -- per-RBP Stockholm alignments
# They are served under /static/structures/ (via the prefixed STATICFILES_DIRS
# entry below), so the on-disk path maps straight to the URL path. In dev,
# runserver serves them; in production run `collectstatic` and let Apache serve
# STATIC_ROOT (or Alias the structures dir) directly.
STATIC_URL = "/static/"
STRUCTURES_DIR = Path(
    os.getenv("STRUCTURES_DIR", str(BASE_DIR.parent / "structures"))
)
STATICFILES_DIRS = [
    BASE_DIR / "static",
    ("structures", STRUCTURES_DIR),
]
STATIC_ROOT = BASE_DIR / "staticfiles"

# Built Vite SPA. The web server serves its real files from disk; Django only
# returns index.html for client-side routes (see api.views.spa). Lives at the
# repo root alongside backend/.
FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"

# Behind a reverse proxy / mod_wsgi terminating TLS, trust the forwarded scheme.
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

# Send logs to stderr so DB/connection errors show up in `upsun log app`.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"stderr": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["stderr"], "level": os.getenv("LOG_LEVEL", "ERROR")},
}
