// PM2 process definition for library.example.com (digital library).
//
// Production layout:
//   library.example.com        -> nginx serves frontend/dist (static build)
//   library.example.com/admin/ -> nginx serves admin/dist    (static build, base=/admin/)
//   api.library.example.com    -> nginx proxies to this gunicorn on 127.0.0.1:1014
//
//   pm2 start ecosystem.config.cjs && pm2 save
module.exports = {
  apps: [
    {
      name: 'bsm_library_backend',
      cwd: `${__dirname}/backend`,
      interpreter: `${__dirname}/backend/venv/bin/python`,
      script: `${__dirname}/backend/venv/bin/gunicorn`,
      args: `--config ${__dirname}/backend/gunicorn.conf.py config.wsgi:application`,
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
