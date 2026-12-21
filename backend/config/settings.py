"""Django settings for the BSM electronic library (api.library.example.com).

Production topology
-------------------
    browser --HTTPS--> Caddy (OPNsense) --HTTP:80--> nginx --> gunicorn (127.0.0.1:1014)

TLS is terminated by Caddy, therefore Django must trust the X-Forwarded-*
headers that nginx passes through. Every environment specific value is read
from the .env file next to manage.py; nothing secret is hard-coded here.
"""
from pathlib import Path
import os
from datetime import timedelta

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')


def env_bool(name, default='0'):
    return os.getenv(name, default).strip().lower() in {'1', 'true', 'yes', 'on'}


def env_list(name, default=''):
    return [item.strip() for item in os.getenv(name, default).split(',') if item.strip()]


SECRET_KEY = os.getenv('DJANGO_SECRET_KEY', 'dev-only-insecure-key-change-me')
DEBUG = env_bool('DJANGO_DEBUG', '0')
if not DEBUG and SECRET_KEY in {'', 'dev-only-insecure-key-change-me', 'change-me'}:
    from django.core.exceptions import ImproperlyConfigured
    raise ImproperlyConfigured('Set DJANGO_SECRET_KEY in backend/.env (required when DJANGO_DEBUG=0).')
ALLOWED_HOSTS = env_list('DJANGO_ALLOWED_HOSTS', 'api.library.example.com,library.example.com,127.0.0.1,localhost')

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',
    'rest_framework',
    'rest_framework.authtoken',
    'rest_framework_simplejwt',
    'drf_spectacular',
    'accounts',
    'catalog',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

try:  # WhiteNoise is optional: nginx already serves /static/ in production.
    import whitenoise  # noqa: F401
except ImportError:
    MIDDLEWARE.remove('whitenoise.middleware.WhiteNoiseMiddleware')

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'
ASGI_APPLICATION = 'config.asgi.application'

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / os.getenv('SQLITE_NAME', 'db.sqlite3'),
        'OPTIONS': {'timeout': 20},
    }
}

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
]

LANGUAGE_CODE = 'uz'
TIME_ZONE = 'Asia/Tashkent'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STORAGES = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    # CompressedStaticFilesStorage (not the *Manifest* variant) keeps working even
    # when collectstatic has not been run yet — a manifest miss would 500 the admin.
    'staticfiles': {'BACKEND': 'whitenoise.storage.CompressedStaticFilesStorage'}
    if 'whitenoise.middleware.WhiteNoiseMiddleware' in MIDDLEWARE
    else {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
}
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# Book PDFs are uploaded through the admin panel; allow reasonably large files.
DATA_UPLOAD_MAX_MEMORY_SIZE = int(os.getenv('DATA_UPLOAD_MAX_MEMORY_SIZE', 128 * 1024 * 1024))
FILE_UPLOAD_MAX_MEMORY_SIZE = int(os.getenv('FILE_UPLOAD_MAX_MEMORY_SIZE', 10 * 1024 * 1024))

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
AUTH_USER_MODEL = 'accounts.User'

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.AllowAny',
    ),
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
    'DEFAULT_PAGINATION_CLASS': 'catalog.pagination.StandardPagination',
    'PAGE_SIZE': 20,
    'DEFAULT_THROTTLE_CLASSES': (
        'rest_framework.throttling.ScopedRateThrottle',
    ),
    'DEFAULT_THROTTLE_RATES': {
        'login': os.getenv('THROTTLE_LOGIN', '20/min'),
        'password-reset': os.getenv('THROTTLE_PASSWORD_RESET', '10/hour'),
        'contact': os.getenv('THROTTLE_CONTACT', '10/hour'),
    },
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=int(os.getenv('JWT_ACCESS_MINUTES', 60))),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=int(os.getenv('JWT_REFRESH_DAYS', 7))),
    'AUTH_HEADER_TYPES': ('Bearer',),
    'UPDATE_LAST_LOGIN': True,
}

SPECTACULAR_SETTINGS = {
    'TITLE': 'BSM Electronic Library API',
    'DESCRIPTION': 'Online library backend with books, genres, HEMIS auth and admin roles.',
    'VERSION': '1.0.0',
    'SERVE_INCLUDE_SCHEMA': False,
}

# ---------------------------------------------------------------- CORS / CSRF
FRONTEND_URL = os.getenv('FRONTEND_URL', 'https://library.example.com').rstrip('/')
ADMIN_URL = os.getenv('ADMIN_URL', f'{FRONTEND_URL}/admin/')
API_PUBLIC_URL = os.getenv('API_PUBLIC_URL', 'https://api.library.example.com').rstrip('/')

CORS_ALLOW_ALL_ORIGINS = env_bool('CORS_ALLOW_ALL_ORIGINS', '0')
CORS_ALLOWED_ORIGINS = env_list(
    'CORS_ALLOWED_ORIGINS',
    f'{FRONTEND_URL},https://www.library.example.com,http://localhost:1015,http://localhost:1016',
)
CORS_ALLOW_CREDENTIALS = True
# The catalog serves PDFs through XHR; the browser needs to read the filename.
CORS_EXPOSE_HEADERS = ['Content-Disposition', 'Content-Length']

CSRF_TRUSTED_ORIGINS = env_list(
    'CSRF_TRUSTED_ORIGINS',
    f'{FRONTEND_URL},https://www.library.example.com,{API_PUBLIC_URL}',
)

# ------------------------------------------------------- Reverse proxy / TLS
# nginx sits behind the OPNsense Caddy that terminates TLS.
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
USE_X_FORWARDED_HOST = True
USE_X_FORWARDED_PORT = True

if not DEBUG:
    SESSION_COOKIE_SECURE = env_bool('SESSION_COOKIE_SECURE', '1')
    CSRF_COOKIE_SECURE = env_bool('CSRF_COOKIE_SECURE', '1')
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = 'Lax'
    CSRF_COOKIE_SAMESITE = 'Lax'
    SECURE_CONTENT_TYPE_NOSNIFF = True
    SECURE_REFERRER_POLICY = 'same-origin'
    X_FRAME_OPTIONS = 'DENY'
    # HSTS is emitted by Caddy at the edge; keep it off here to avoid duplicates.
    SECURE_HSTS_SECONDS = int(os.getenv('SECURE_HSTS_SECONDS', 0))

# ------------------------------------------------------------------ E-mail
EMAIL_BACKEND = os.getenv('EMAIL_BACKEND', 'django.core.mail.backends.console.EmailBackend')
EMAIL_HOST = os.getenv('EMAIL_HOST', '')
EMAIL_PORT = int(os.getenv('EMAIL_PORT', 587))
EMAIL_USE_TLS = env_bool('EMAIL_USE_TLS', '1')
EMAIL_HOST_USER = os.getenv('EMAIL_HOST_USER', '')
EMAIL_HOST_PASSWORD = os.getenv('EMAIL_HOST_PASSWORD', '')
DEFAULT_FROM_EMAIL = os.getenv('DEFAULT_FROM_EMAIL', 'bsmhub.py@gmail.com')

# ------------------------------------------------------------------- HEMIS
HEMIS_API_BASE_URL = os.getenv('HEMIS_API_BASE_URL', 'https://student.uztipi.uz/rest').rstrip('/')
HEMIS_TIMEOUT = int(os.getenv('HEMIS_TIMEOUT', 20))
# Public directory of HEMIS universities (the data source behind hemis.uz/universities).
# Synced into the University table by `manage.py sync_universities`.
HEMIS_UNIVERSITIES_SOURCE_URL = os.getenv(
    'HEMIS_UNIVERSITIES_SOURCE_URL',
    'https://script.google.com/macros/s/AKfycbyKjVFQ5g5NMJ9dPWcLfZ5fVDPtDklqELjy2eCAfcTWN1zjGgF_uA5EbzNW6DGMtzTB/exec',
)

# ----------------------------------------------------------------- Logging
LOG_LEVEL = os.getenv('LOG_LEVEL', 'INFO').upper()
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'standard': {'format': '[{asctime}] {levelname} {name}: {message}', 'style': '{'},
    },
    'handlers': {
        'console': {'class': 'logging.StreamHandler', 'formatter': 'standard'},
    },
    'root': {'handlers': ['console'], 'level': LOG_LEVEL},
    'loggers': {
        'django.request': {'handlers': ['console'], 'level': 'ERROR', 'propagate': False},
    },
}
