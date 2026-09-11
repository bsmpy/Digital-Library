"""Parse the public HEMIS universities directory and upsert it into the DB.

The list shown on https://hemis.uz/universities/ is served by a Google Apps
Script endpoint (see settings.HEMIS_UNIVERSITIES_SOURCE_URL) that returns a JSON
array of objects:

    {"id", "code", "name", "type", "employeeLink", "userLink"}

Each institution runs its own HEMIS student cabinet under `userLink`, which the
library's student login uses to authenticate. Rows without a `userLink` cannot be
used for student sign-in and are stored inactive.

Usage:
    python manage.py sync_universities
    python manage.py sync_universities --url <override>
    python manage.py sync_universities --dry-run
"""
import requests
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from accounts.models import University

# The endpoint refuses requests without a browser User-Agent (returns a 404 HTML page).
BROWSER_HEADERS = {
    'User-Agent': (
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 '
        '(KHTML, like Gecko) Chrome/140.0 Safari/537.36'
    ),
    'Accept': 'application/json, text/plain, */*',
    'Referer': 'https://hemis.uz/',
}


class Command(BaseCommand):
    help = 'Sync the HEMIS university directory into the University table.'

    def add_arguments(self, parser):
        parser.add_argument('--url', default=None, help='Override the source URL.')
        parser.add_argument('--timeout', type=int, default=90, help='HTTP timeout in seconds.')
        parser.add_argument('--dry-run', action='store_true', help='Parse and report without writing.')

    def handle(self, *args, **options):
        url = options['url'] or settings.HEMIS_UNIVERSITIES_SOURCE_URL
        if not url:
            raise CommandError('No source URL configured (HEMIS_UNIVERSITIES_SOURCE_URL).')

        self.stdout.write(f'Fetching {url} ...')
        try:
            response = requests.get(url, headers=BROWSER_HEADERS, timeout=options['timeout'], allow_redirects=True)
        except requests.RequestException as exc:
            raise CommandError(f'Request failed: {exc}')

        if response.status_code != 200:
            raise CommandError(f'Unexpected status {response.status_code} from source.')
        try:
            rows = response.json()
        except ValueError:
            raise CommandError('Source did not return JSON (the endpoint may require a browser User-Agent).')
        if not isinstance(rows, list) or not rows:
            raise CommandError('Source returned an empty or unexpected payload.')

        created = updated = skipped = inactive = 0
        seen_codes = set()

        for row in rows:
            code = str(row.get('code') or '').strip()
            name = str(row.get('name') or '').strip()
            if not code or not name:
                skipped += 1
                continue
            if code in seen_codes:
                skipped += 1
                continue
            seen_codes.add(code)

            student_link = self._clean_host(row.get('userLink'))
            employee_link = self._clean_host(row.get('employeeLink'))
            type_code = row.get('type')
            try:
                type_code = int(type_code) if type_code not in (None, '') else None
            except (TypeError, ValueError):
                type_code = None
            # Only institutions with a student cabinet can be used for student login.
            is_active = bool(student_link)
            if not is_active:
                inactive += 1

            defaults = {
                'name': name,
                'type_code': type_code,
                'employee_link': employee_link,
                'student_link': student_link,
                'is_active': is_active,
            }

            if options['dry_run']:
                continue

            _, was_created = University.objects.update_or_create(code=code, defaults=defaults)
            if was_created:
                created += 1
            else:
                updated += 1

        total = len(seen_codes)
        if options['dry_run']:
            self.stdout.write(self.style.WARNING(
                f'[dry-run] {total} universities parsed '
                f'({inactive} without student link), {skipped} rows skipped.'
            ))
            return

        self.stdout.write(self.style.SUCCESS(
            f'Done. {total} universities: {created} created, {updated} updated, '
            f'{inactive} without student link (inactive), {skipped} rows skipped.'
        ))

    @staticmethod
    def _clean_host(value):
        host = str(value or '').strip().strip('/')
        if not host or host.lower() in {'-', 'none', 'null'}:
            return ''
        for prefix in ('https://', 'http://'):
            if host.lower().startswith(prefix):
                host = host[len(prefix):]
        return host.strip('/')[:255]
