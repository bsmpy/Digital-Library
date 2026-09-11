from __future__ import annotations

from io import BytesIO
from pathlib import Path
from urllib.parse import urlparse

from django.core.files.base import ContentFile
from pypdf import PdfReader, PdfWriter

LIBRARY_AVAILABLE_TEXT = {
    'uz': 'Axborot-resurslar markazida mavjud',
    'ru': 'Доступно в информационно-ресурсном центре',
    'en': 'Available at the Information Resource Center',
}

LIBRARY_VISIT_TEXT = {
    'uz': 'Kitobning to‘liq matni bilan tanishish istagida bo‘lsangiz, Axborot-resurs markaziga tashrif buyurishingiz mumkin.',
    'ru': 'Если вы хотите ознакомиться с полным текстом книги, вы можете посетить Информационно-ресурсный центр.',
    'en': 'If you would like to read the full text of the book, you may visit the Information Resource Center.',
}

OPEN_LINKS_NOTE_TEXT = {
    'uz': 'Bu kitobni ochiq va bepul havolalarda o‘qishingiz mumkin.',
    'ru': 'Эту книгу можно прочитать по открытым и бесплатным ссылкам.',
    'en': 'You can read this book using open and free links.',
}

SUPPORTED_SITE_LANGS = ['uz', 'ru', 'en']
SUPPORTED_BOOK_LANGUAGES = ['Uzbek', 'Russian', 'English', 'Kazakh', 'Azerbaijani', 'Turkish']
MAX_PREVIEW_PAGES = 6


def get_lang(request) -> str:
    lang = (request.query_params.get('lang') or request.headers.get('Accept-Language') or 'uz').lower()
    lang = lang.split(',')[0].split('-')[0].strip()
    return lang if lang in SUPPORTED_SITE_LANGS else 'uz'


def get_auto_description_map(is_teacher_allowed: bool) -> dict[str, str]:
    return LIBRARY_AVAILABLE_TEXT if is_teacher_allowed else LIBRARY_VISIT_TEXT


def get_open_links(book) -> list[dict[str, str]]:
    links = []
    for index, value in enumerate([
        getattr(book, 'open_link_1', ''),
        getattr(book, 'open_link_2', ''),
        getattr(book, 'open_link_3', ''),
    ], start=1):
        if not value:
            continue
        parsed = urlparse(value)
        hostname = parsed.netloc or f'Link {index}'
        label = hostname.replace('www.', '')
        links.append({'url': value, 'label': label})
    return links


def get_modal_note(book, lang: str) -> str:
    if getattr(book, 'open_links_enabled', False):
        return OPEN_LINKS_NOTE_TEXT[lang]
    if getattr(book, 'teacher_permission', False):
        return LIBRARY_AVAILABLE_TEXT[lang]
    return LIBRARY_VISIT_TEXT[lang]


def generate_limited_preview_content(pdf_file, max_pages: int = MAX_PREVIEW_PAGES) -> ContentFile | None:
    if not pdf_file:
        return None

    current_pos = None
    if hasattr(pdf_file, 'tell'):
        try:
            current_pos = pdf_file.tell()
        except Exception:
            current_pos = None

    try:
        if hasattr(pdf_file, 'seek'):
            pdf_file.seek(0)
        reader = PdfReader(pdf_file)
        writer = PdfWriter()
        pages_to_copy = min(max_pages, len(reader.pages))
        for page_index in range(pages_to_copy):
            writer.add_page(reader.pages[page_index])

        output = BytesIO()
        writer.write(output)
        output.seek(0)
        return ContentFile(output.read())
    finally:
        if current_pos is not None and hasattr(pdf_file, 'seek'):
            try:
                pdf_file.seek(current_pos)
            except Exception:
                pass


def sync_book_files_and_descriptions(book, regenerate_preview: bool = False, save: bool = True) -> None:
    descriptions = get_auto_description_map(book.teacher_permission)
    book.description_uz = descriptions['uz']
    book.description_ru = descriptions['ru']
    book.description_en = descriptions['en']

    if not book.open_links_enabled:
        book.open_link_1 = ''
        book.open_link_2 = ''
        book.open_link_3 = ''

    if book.preview_pdf and (regenerate_preview or not book.limited_preview_pdf):
        content = generate_limited_preview_content(book.preview_pdf)
        if content is not None:
            original_name = Path(book.preview_pdf.name).stem or f'book-{book.pk}'
            book.limited_preview_pdf.save(
                f'previews/limited/{original_name}-preview-6-pages.pdf',
                content,
                save=False,
            )

    if save:
        book.save()
