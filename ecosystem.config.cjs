// PM2 process definition for library.sammy.uz (BSM elektron kutubxona).
//
// Production layout:
//   library.sammy.uz        -> nginx serves frontend/dist (static build)
//   library.sammy.uz/admin/ -> nginx serves admin/dist    (static build, base=/admin/)
//   api.library.sammy.uz    -> nginx proxies to this gunicorn on 127.0.0.1:1014
//
//   pm2 start ecosystem.config.cjs && pm2 save
module.exports = {
  apps: [
    {
      name: 'bsm_library_backend',
      cwd: '/www/wwwroot/education/library.sammy.uz/backend',
      interpreter: '/www/wwwroot/education/library.sammy.uz/backend/venv/bin/python',
      script: '/www/wwwroot/education/library.sammy.uz/backend/venv/bin/gunicorn',
      args: '--config /www/wwwroot/education/library.sammy.uz/backend/gunicorn.conf.py config.wsgi:application',
      env: {
        DJANGO_SETTINGS_MODULE: 'config.settings',
        PYTHONUNBUFFERED: '1',
        // Bound to loopback only — nginx is the single public entry point.
        GUNICORN_BIND: '127.0.0.1:1014',
        GUNICORN_WORKERS: '3',
        LOG_LEVEL: 'INFO',
      },
      autorestart: true,
      max_restarts: 20,
      restart_delay: 3000,
      kill_timeout: 30000,
      max_memory_restart: '512M',
    },
  ],
}
