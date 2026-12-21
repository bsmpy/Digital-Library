"""Gunicorn configuration for the BSM electronic library API (api.library.example.com)."""
import multiprocessing
import os

bind = os.getenv('GUNICORN_BIND', '127.0.0.1:1014')
workers = int(os.getenv('GUNICORN_WORKERS', min(multiprocessing.cpu_count() * 2 + 1, 4)))
worker_class = 'gthread'
threads = int(os.getenv('GUNICORN_THREADS', 4))
timeout = int(os.getenv('GUNICORN_TIMEOUT', 180))
graceful_timeout = 45
keepalive = 5
max_requests = 1000
max_requests_jitter = 100
forwarded_allow_ips = '127.0.0.1'
accesslog = '-'
errorlog = '-'
capture_output = True
loglevel = os.getenv('LOG_LEVEL', 'info').lower()
