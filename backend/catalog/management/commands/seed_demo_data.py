from io import BytesIO
from pathlib import Path
from django.core.files.base import ContentFile
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model
from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from accounts.models import UserRole
from catalog.models import Book, Genre

User = get_user_model()


def make_cover(title: str, author: str) -> bytes:
    image = Image.new('RGB', (800, 1200), color=(79, 70, 229))
    draw = ImageDraw.Draw(image)
    try:
        font_title = ImageFont.truetype('DejaVuSans-Bold.ttf', 48)
        font_author = ImageFont.truetype('DejaVuSans.ttf', 32)
    except Exception:
        font_title = ImageFont.load_default()
        font_author = ImageFont.load_default()
    draw.rounded_rectangle((60, 60, 740, 1140), radius=40, fill=(255, 255, 255))
    draw.text((110, 220), title[:60], font=font_title, fill=(31, 41, 55))
    draw.text((110, 350), author[:60], font=font_author, fill=(99, 102, 241))
    draw.text((110, 980), 'Virtual Kutubxona', font=font_author, fill=(107, 114, 128))
    buf = BytesIO()
    image.save(buf, format='PNG')
    return buf.getvalue()


def make_preview_pdf(title: str, author: str) -> bytes:
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    for page in range(1, 7):
        pdf.setFont('Helvetica-Bold', 22)
        pdf.drawString(70, height - 90, title)
        pdf.setFont('Helvetica', 14)
        pdf.drawString(70, height - 120, f'Author: {author}')
        pdf.drawString(70, height - 150, f'Preview page {page} / 6')
        text = pdf.beginText(70, height - 210)
        text.setFont('Helvetica', 12)
        lines = [
            'This is a demo preview PDF for the university library project.',
            'The preview contains 6 pages as requested for online reading and downloading.',
            'In production, the librarian can upload a real preview PDF for each book.',
            'If you want to read the full book, please come to the library and request access.',
            '',
            'Virtual Kutubxona / University Library',
        ]
        for _ in range(12):
            for line in lines:
                text.textLine(line)
        pdf.drawText(text)
        pdf.showPage()
    pdf.save()
    return buffer.getvalue()


class Command(BaseCommand):
    help = 'Seed demo genres, books and staff users.'

    def handle(self, *args, **options):
        # Creates staff accounts with publicly known passwords: never in production.
        if not settings.DEBUG:
            raise CommandError('seed_demo_data runs only with DJANGO_DEBUG=1.')

        def ensure_user(email, password, **defaults):
            instance = User.objects.filter(email=email).first()
            if not instance:
                instance = User.objects.create_user(email=email, password=password, **defaults)
            else:
                for key, value in defaults.items():
                    setattr(instance, key, value)
                instance.username = email
                instance.set_password(password)
                instance.save()
            return instance

        developer = ensure_user(
            'developer@library.uz', 'Developer123!',
            first_name='Main', last_name='Developer', middle_name='System',
            role=UserRole.DEVELOPER, is_staff=True, is_superuser=True,
        )

        super_admin = ensure_user(
            'superadmin@library.uz', 'SuperAdmin123!',
            first_name='Super', last_name='Admin', middle_name='Library',
            role=UserRole.SUPER_ADMIN, is_staff=True,
        )

        admin_user = ensure_user(
            'admin@library.uz', 'Admin123!',
            first_name='Admin', last_name='Library', middle_name='Main',
            role=UserRole.ADMIN, is_staff=True,
        )

        user = ensure_user(
            'student@library.uz', 'Student123!',
            first_name='Student', last_name='Demo', middle_name='User', role=UserRole.USER,
        )

        genres = [
            ('badiiy', 'Badiiy', 'Художественная', 'Fiction', 'book'),
            ('ilmiy', 'Ilmiy', 'Научная', 'Science', 'flask'),
            ('tarix', 'Tarix', 'История', 'History', 'landmark'),
            ('bolalar', 'Bolalar', 'Детская', 'Children', 'child'),
            ('texnologiya', 'Texnologiya', 'Технологии', 'Technology', 'laptop'),
            ('psixologiya', 'Psixologiya', 'Психология', 'Psychology', 'brain'),
            ('iqtisod', 'Iqtisod', 'Экономика', 'Economics', 'chart'),
            ('huquq', 'Huquq', 'Право', 'Law', 'scale'),
            ('tibbiyot', 'Tibbiyot', 'Медицина', 'Medicine', 'heart'),
            ('pedagogika', 'Pedagogika', 'Педагогика', 'Pedagogy', 'graduation-cap'),
            ('matematika', 'Matematika', 'Математика', 'Mathematics', 'calculator'),
            ('filologiya', 'Filologiya', 'Филология', 'Philology', 'language'),
            ('falsafa', 'Falsafa', 'Философия', 'Philosophy', 'lightbulb'),
            ('sanat', 'Sanat', 'Искусство', 'Art', 'palette'),
        ]
        genre_map = {}
        for slug, uz, ru, en, icon in genres:
            genre, _ = Genre.objects.get_or_create(
                slug=slug,
                defaults={'name_uz': uz, 'name_ru': ru, 'name_en': en, 'icon': icon}
            )
            genre_map[slug] = genre

        books = [
            ('O\'tkan kunlar', 'Минувшие дни', 'Bygone Days', 'Abdulla Qodiriy', 'badiiy', 1926, 6, 4.8),
            ('Navoiy G\'azallari', 'Газели Навои', 'Navoi Ghazals', 'Alisher Navoiy', 'badiiy', 1490, 6, 4.9),
            ('Fizika asoslari', 'Основы физики', 'Physics Fundamentals', 'Ahmad Karimov', 'ilmiy', 2022, 6, 4.5),
            ('O\'zbekiston tarixi', 'История Узбекистана', 'History of Uzbekistan', 'Rustam Aliyev', 'tarix', 2021, 6, 4.7),
            ('Alpomish', 'Алпомыш', 'Alpomish', 'Xalq dostoni', 'bolalar', 1000, 6, 4.6),
            ('Dasturlash asoslari', 'Основы программирования', 'Programming Basics', 'Jamshidbek Tursunov', 'texnologiya', 2023, 6, 4.4),
            ('Shum bola', 'Шум бала', 'The Mischievous Boy', 'G\'afur G\'ulom', 'badiiy', 1936, 6, 4.8),
            ('Kimyo darsligi', 'Учебник химии', 'Chemistry Textbook', 'Nodira Umarova', 'ilmiy', 2022, 6, 4.3),
            ('Amir Temur', 'Амир Темур', 'Amir Temur', 'Akademik Shukurov', 'tarix', 2020, 6, 4.9),
            ('Ertaklar dunyosi', 'Мир сказок', 'World of Tales', 'Turli mualliflar', 'bolalar', 2021, 6, 4.7),
            ('Sun\'iy intellekt', 'Искусственный интеллект', 'Artificial Intelligence', 'Bobur Malikov', 'texnologiya', 2023, 6, 4.6),
            ('Boburnoma', 'Бабурнаме', 'Baburnama', 'Zahiriddin Muhammad Bobur', 'tarix', 1526, 6, 4.8),
        ]

        for idx, (uz, ru, en, author, genre_slug, year, pages, rating) in enumerate(books, start=1):
            book, created = Book.objects.get_or_create(
                title_uz=uz,
                defaults={
                    'title_ru': ru,
                    'title_en': en,
                    'author': author,
                    'genre': genre_map[genre_slug],
                    'description_uz': f'{uz} haqida qisqacha tavsif. Bu demo kitob.',
                    'description_ru': f'Краткое описание книги {ru}. Это демо-книга.',
                    'description_en': f'Short description of the book {en}. This is a demo book.',
                    'published_year': year,
                    'pages_count': pages,
                    'language': 'Uzbek',
                    'rating': rating,
                    'created_by': developer,
                }
            )
            if created or not book.cover:
                book.cover.save(f'book-{idx}.png', ContentFile(make_cover(uz, author)), save=False)
            if created or not book.preview_pdf:
                book.preview_pdf.save(f'book-{idx}-preview.pdf', ContentFile(make_preview_pdf(uz, author)), save=False)
            if created:
                book.open_count = idx * 7
                book.download_count = idx * 11
            book.save()

        self.stdout.write(self.style.SUCCESS('Demo data seeded successfully.'))
        self.stdout.write('Developer: developer@library.uz / Developer123!')
        self.stdout.write('Super Admin: superadmin@library.uz / SuperAdmin123!')
        self.stdout.write('Admin: admin@library.uz / Admin123!')
        self.stdout.write('User: student@library.uz / Student123!')
