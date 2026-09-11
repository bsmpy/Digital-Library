from django.conf import settings
from django.db import models
from django.utils import timezone

from .utils import SUPPORTED_BOOK_LANGUAGES


class Genre(models.Model):
    name_uz = models.CharField(max_length=120)
    name_ru = models.CharField(max_length=120)
    name_en = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    icon = models.CharField(max_length=50, blank=True, default='book')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_genres')
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='updated_genres')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name_uz']

    def __str__(self):
        return self.name_uz


class Book(models.Model):
    LANGUAGE_CHOICES = [(item, item) for item in SUPPORTED_BOOK_LANGUAGES]

    genre = models.ForeignKey(Genre, on_delete=models.SET_NULL, null=True, related_name='books')
    title_uz = models.CharField(max_length=255)
    title_ru = models.CharField(max_length=255)
    title_en = models.CharField(max_length=255)
    author = models.CharField(max_length=255)
    teacher_permission = models.BooleanField(default=False)
    description_uz = models.TextField()
    description_ru = models.TextField()
    description_en = models.TextField()
    cover = models.ImageField(upload_to='covers/', blank=True, null=True)
    preview_pdf = models.FileField(upload_to='books/')
    limited_preview_pdf = models.FileField(upload_to='previews/limited/', blank=True, null=True)
    published_year = models.PositiveIntegerField(default=2024)
    pages_count = models.PositiveIntegerField(default=6)
    language = models.CharField(max_length=30, choices=LANGUAGE_CHOICES, default='Uzbek')
    rating = models.DecimalField(max_digits=3, decimal_places=1, default=4.5)
    open_links_enabled = models.BooleanField(default=False)
    open_link_1 = models.URLField(blank=True, default='')
    open_link_2 = models.URLField(blank=True, default='')
    open_link_3 = models.URLField(blank=True, default='')
    open_count = models.PositiveIntegerField(default=0)
    download_count = models.PositiveIntegerField(default=0)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_books')
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='updated_books')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title_uz




class FavoriteBook(models.Model):
    book = models.ForeignKey(Book, on_delete=models.CASCADE, related_name='favorites')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='favorite_books')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('book', 'user')
        ordering = ['-created_at']
        verbose_name = 'Favorite book'
        verbose_name_plural = 'Favorite books'

    def __str__(self):
        return f'{self.user} → {self.book}'


class BookOpenEvent(models.Model):
    book = models.ForeignKey(Book, on_delete=models.CASCADE, related_name='open_events')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class DownloadEvent(models.Model):
    book = models.ForeignKey(Book, on_delete=models.CASCADE, related_name='download_events')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class SitePageContent(models.Model):
    class PageKey(models.TextChoices):
        CONTACT = 'contact', "Bog'lanish"
        FAQ = 'faq', "Ko'p beriladigan savollar"
        TERMS = 'terms', 'Foydalanish shartlari'
        PRIVACY = 'privacy', 'Maxfiylik siyosati'
        SUPPORT = 'support', "Qo'llab-quvvatlash"

    key = models.CharField(max_length=30, choices=PageKey.choices, unique=True)
    title_uz = models.CharField(max_length=255)
    title_ru = models.CharField(max_length=255)
    title_en = models.CharField(max_length=255)
    description_uz = models.TextField(blank=True, default='')
    description_ru = models.TextField(blank=True, default='')
    description_en = models.TextField(blank=True, default='')
    content_uz = models.TextField(blank=True, default='')
    content_ru = models.TextField(blank=True, default='')
    content_en = models.TextField(blank=True, default='')
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_site_pages')
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='updated_site_pages')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['key']
        verbose_name = 'Site page content'
        verbose_name_plural = 'Site page contents'

    def __str__(self):
        return self.title_uz or self.key


class ContactInfo(models.Model):
    email = models.EmailField(blank=True, default='')
    phone = models.CharField(max_length=50, blank=True, default='')
    address_uz = models.TextField(blank=True, default='')
    address_ru = models.TextField(blank=True, default='')
    address_en = models.TextField(blank=True, default='')
    working_hours_uz = models.CharField(max_length=255, blank=True, default='')
    working_hours_ru = models.CharField(max_length=255, blank=True, default='')
    working_hours_en = models.CharField(max_length=255, blank=True, default='')
    gmail = models.EmailField(blank=True, default='')
    discord = models.CharField(max_length=100, blank=True, default='')
    github = models.URLField(blank=True, default='')
    telegram = models.URLField(blank=True, default='')
    instagram = models.URLField(blank=True, default='')
    facebook = models.URLField(blank=True, default='')
    youtube = models.URLField(blank=True, default='')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_contact_infos')
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='updated_contact_infos')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Contact info'
        verbose_name_plural = 'Contact info'

    def __str__(self):
        return self.email or 'Library contact info'


class ContactMessage(models.Model):
    first_name = models.CharField(max_length=150)
    last_name = models.CharField(max_length=150, blank=True, default='')
    email = models.EmailField()
    phone = models.CharField(max_length=50, blank=True, default='')
    subject = models.CharField(max_length=255, blank=True, default='')
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['is_read', '-created_at']

    def mark_read(self):
        if not self.is_read:
            self.is_read = True
            self.read_at = timezone.now()
            self.save(update_fields=['is_read', 'read_at'])

    def __str__(self):
        return f"{self.first_name} {self.last_name}".strip() or self.email


class AdminActivityLog(models.Model):
    ACTION_CHOICES = [
        ('CREATE', 'Create'),
        ('UPDATE', 'Update'),
        ('DELETE', 'Delete'),
    ]
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='admin_activity_logs')
    action = models.CharField(max_length=20, choices=ACTION_CHOICES)
    object_type = models.CharField(max_length=80)
    object_id = models.CharField(max_length=80, blank=True, default='')
    object_label = models.CharField(max_length=255, blank=True, default='')
    details = models.JSONField(blank=True, default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Admin activity log'
        verbose_name_plural = 'Admin activity logs'

    def __str__(self):
        return f'{self.actor} {self.action} {self.object_type} {self.object_label}'
