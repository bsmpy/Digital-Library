from __future__ import annotations

from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import AdminActivityLog, Book, ContactInfo, ContactMessage, FavoriteBook, Genre, SitePageContent
from .utils import (
    SUPPORTED_BOOK_LANGUAGES,
    get_auto_description_map,
    get_modal_note,
    get_open_links,
    sync_book_files_and_descriptions,
)

User = get_user_model()


def _absolute_or_none(request, path):
    if request and path:
        return request.build_absolute_uri(path)
    return None


def _user_label(user):
    if not user:
        return ''
    return getattr(user, 'username', '') or getattr(user, 'full_name', '') or getattr(user, 'email', '') or str(user)


class GenreSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    books_count = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    updated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Genre
        fields = [
            'id', 'slug', 'icon', 'name_uz', 'name_ru', 'name_en', 'name', 'books_count',
            'created_by', 'created_by_name', 'updated_by', 'updated_by_name', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_by', 'created_by_name', 'updated_by', 'updated_by_name', 'created_at', 'updated_at']

    def get_name(self, obj) -> str:
        lang = self.context.get('lang', 'uz')
        return getattr(obj, f'name_{lang}', obj.name_uz)

    def get_books_count(self, obj) -> int:
        annotated = getattr(obj, 'books_count', None)
        if annotated is not None:
            return annotated
        return getattr(obj, 'books', None).count() if getattr(obj, 'pk', None) else 0

    def get_created_by_name(self, obj) -> str:
        return _user_label(obj.created_by)

    def get_updated_by_name(self, obj) -> str:
        return _user_label(obj.updated_by)


class BookListSerializer(serializers.ModelSerializer):
    genre = GenreSerializer(read_only=True)
    cover_url = serializers.SerializerMethodField()
    title = serializers.SerializerMethodField()
    description = serializers.SerializerMethodField()
    read_url = serializers.SerializerMethodField()
    download_url = serializers.SerializerMethodField()
    track_open_url = serializers.SerializerMethodField()
    track_download_url = serializers.SerializerMethodField()
    favorite_url = serializers.SerializerMethodField()
    favorite_count = serializers.SerializerMethodField()
    is_favorite = serializers.SerializerMethodField()
    open_links = serializers.SerializerMethodField()
    modal_note = serializers.SerializerMethodField()
    can_read_full = serializers.SerializerMethodField()
    can_download_full = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    updated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Book
        fields = [
            'id', 'genre', 'title_uz', 'title_ru', 'title_en', 'title', 'author',
            'teacher_permission',
            'description_uz', 'description_ru', 'description_en', 'description',
            'cover', 'cover_url', 'published_year', 'pages_count', 'language',
            'rating', 'open_links_enabled', 'open_link_1', 'open_link_2', 'open_link_3', 'open_links',
            'open_count', 'download_count', 'favorite_count', 'is_favorite', 'created_at', 'updated_at', 'modal_note',
            'created_by', 'created_by_name', 'updated_by', 'updated_by_name',
            'can_read_full', 'can_download_full',
            'read_url', 'download_url', 'track_open_url', 'track_download_url', 'favorite_url',
        ]
        read_only_fields = ['id', 'created_by', 'created_by_name', 'updated_by', 'updated_by_name', 'created_at', 'updated_at']

    def get_cover_url(self, obj) -> str | None:
        request = self.context.get('request')
        if obj.cover and request:
            return request.build_absolute_uri(obj.cover.url)
        return None

    def get_title(self, obj) -> str:
        lang = self.context.get('lang', 'uz')
        return getattr(obj, f'title_{lang}', obj.title_uz)

    def get_description(self, obj) -> str:
        lang = self.context.get('lang', 'uz')
        return getattr(obj, f'description_{lang}', obj.description_uz)

    def get_read_url(self, obj) -> str | None:
        request = self.context.get('request')
        return _absolute_or_none(request, f'/api/books/{obj.pk}/read/')

    def get_download_url(self, obj) -> str | None:
        request = self.context.get('request')
        return _absolute_or_none(request, f'/api/books/{obj.pk}/download/')

    def get_track_open_url(self, obj) -> str | None:
        request = self.context.get('request')
        return _absolute_or_none(request, f'/api/books/{obj.pk}/track_open/')

    def get_track_download_url(self, obj) -> str | None:
        request = self.context.get('request')
        return _absolute_or_none(request, f'/api/books/{obj.pk}/track_download/')

    def get_favorite_url(self, obj) -> str | None:
        request = self.context.get('request')
        return _absolute_or_none(request, f'/api/books/{obj.pk}/favorite/')

    def get_favorite_count(self, obj) -> int:
        annotated = getattr(obj, 'favorite_count', None)
        if annotated is not None:
            return annotated
        return obj.favorites.count()

    def get_is_favorite(self, obj) -> bool:
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not user or not user.is_authenticated:
            return False
        return FavoriteBook.objects.filter(book=obj, user=user).exists()

    def get_open_links(self, obj) -> list[dict[str, str]]:
        return get_open_links(obj)

    def get_modal_note(self, obj) -> str:
        lang = self.context.get('lang', 'uz')
        return get_modal_note(obj, lang)

    def get_can_read_full(self, obj) -> bool:
        return obj.teacher_permission

    def get_can_download_full(self, obj) -> bool:
        return obj.teacher_permission

    def get_created_by_name(self, obj) -> str:
        return _user_label(obj.created_by)

    def get_updated_by_name(self, obj) -> str:
        return _user_label(obj.updated_by)


class BookDetailSerializer(BookListSerializer):
    preview_pdf_url = serializers.SerializerMethodField()
    limited_preview_pdf_url = serializers.SerializerMethodField()

    class Meta(BookListSerializer.Meta):
        fields = BookListSerializer.Meta.fields + ['preview_pdf_url', 'limited_preview_pdf_url']

    def get_preview_pdf_url(self, obj) -> str | None:
        # The full PDF is public only for books cleared for it; otherwise
        # readers get the limited preview through the read/ action.
        request = self.context.get('request')
        if request and obj.preview_pdf and obj.teacher_permission:
            return request.build_absolute_uri(obj.preview_pdf.url)
        return None

    def get_limited_preview_pdf_url(self, obj) -> str | None:
        request = self.context.get('request')
        if request and obj.limited_preview_pdf:
            return request.build_absolute_uri(obj.limited_preview_pdf.url)
        return None


class BookCreateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Book
        fields = [
            'id', 'genre', 'title_uz', 'title_ru', 'title_en', 'author',
            'teacher_permission',
            'description_uz', 'description_ru', 'description_en',
            'cover', 'preview_pdf', 'published_year', 'pages_count', 'language', 'rating',
            'open_links_enabled', 'open_link_1', 'open_link_2', 'open_link_3',
        ]

    def validate_preview_pdf(self, value):
        # /media/ is served straight by nginx: refuse anything that is not a PDF.
        if value and not str(value.name).lower().endswith('.pdf'):
            raise serializers.ValidationError('Only PDF files are allowed.')
        return value

    def validate_language(self, value):
        if value not in SUPPORTED_BOOK_LANGUAGES:
            raise serializers.ValidationError('Unsupported book language.')
        return value

    def validate_rating(self, value):
        numeric_value = float(value)
        if numeric_value < 0 or numeric_value > 5:
            raise serializers.ValidationError('Rating must be between 0.0 and 5.0.')
        return value

    def validate(self, attrs):
        attrs = super().validate(attrs)
        open_links_enabled = attrs.get('open_links_enabled', getattr(self.instance, 'open_links_enabled', False))
        if not open_links_enabled:
            attrs['open_link_1'] = ''
            attrs['open_link_2'] = ''
            attrs['open_link_3'] = ''

        descriptions = get_auto_description_map(
            attrs.get('teacher_permission', getattr(self.instance, 'teacher_permission', False))
        )
        attrs['description_uz'] = descriptions['uz']
        attrs['description_ru'] = descriptions['ru']
        attrs['description_en'] = descriptions['en']
        return attrs

    def create(self, validated_data):
        instance = super().create(validated_data)
        sync_book_files_and_descriptions(instance, regenerate_preview=True)
        return instance

    def update(self, instance, validated_data):
        regenerate_preview = 'preview_pdf' in validated_data
        instance = super().update(instance, validated_data)
        sync_book_files_and_descriptions(instance, regenerate_preview=regenerate_preview)
        return instance


class SitePageContentSerializer(serializers.ModelSerializer):
    title = serializers.SerializerMethodField()
    description = serializers.SerializerMethodField()
    content = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    updated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = SitePageContent
        fields = [
            'id', 'key',
            'title_uz', 'title_ru', 'title_en', 'title',
            'description_uz', 'description_ru', 'description_en', 'description',
            'content_uz', 'content_ru', 'content_en', 'content',
            'is_active', 'created_by', 'created_by_name', 'updated_by', 'updated_by_name', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_by', 'created_by_name', 'updated_by', 'updated_by_name', 'created_at', 'updated_at']

    def get_title(self, obj) -> str:
        lang = self.context.get('lang', 'uz')
        return getattr(obj, f'title_{lang}', obj.title_uz)

    def get_description(self, obj) -> str:
        lang = self.context.get('lang', 'uz')
        return getattr(obj, f'description_{lang}', obj.description_uz)

    def get_content(self, obj) -> str:
        lang = self.context.get('lang', 'uz')
        return getattr(obj, f'content_{lang}', obj.content_uz)

    def get_created_by_name(self, obj) -> str:
        return _user_label(obj.created_by)

    def get_updated_by_name(self, obj) -> str:
        return _user_label(obj.updated_by)


class ContactInfoSerializer(serializers.ModelSerializer):
    address = serializers.SerializerMethodField()
    working_hours = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    updated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ContactInfo
        fields = [
            'id', 'email', 'phone',
            'address_uz', 'address_ru', 'address_en', 'address',
            'working_hours_uz', 'working_hours_ru', 'working_hours_en', 'working_hours',
            'gmail', 'discord', 'github',
            'telegram', 'instagram', 'facebook', 'youtube',
            'created_by', 'created_by_name', 'updated_by', 'updated_by_name', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_by', 'created_by_name', 'updated_by', 'updated_by_name', 'created_at', 'updated_at']

    def get_address(self, obj) -> str:
        lang = self.context.get('lang', 'uz')
        return getattr(obj, f'address_{lang}', obj.address_uz)

    def get_working_hours(self, obj) -> str:
        lang = self.context.get('lang', 'uz')
        return getattr(obj, f'working_hours_{lang}', obj.working_hours_uz)

    def get_created_by_name(self, obj) -> str:
        return _user_label(obj.created_by)

    def get_updated_by_name(self, obj) -> str:
        return _user_label(obj.updated_by)


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = [
            'id', 'first_name', 'last_name', 'email', 'phone', 'subject', 'message',
            'is_read', 'read_at', 'created_at', 'updated_at',
        ]
        read_only_fields = ['is_read', 'read_at', 'created_at', 'updated_at']


class ContactMessageAdminSerializer(ContactMessageSerializer):
    class Meta(ContactMessageSerializer.Meta):
        read_only_fields = ['created_at', 'updated_at', 'read_at']


class AdminActivityLogSerializer(serializers.ModelSerializer):
    actor_name = serializers.SerializerMethodField()
    actor_email = serializers.SerializerMethodField()

    class Meta:
        model = AdminActivityLog
        fields = ['id', 'actor', 'actor_name', 'actor_email', 'action', 'object_type', 'object_id', 'object_label', 'details', 'created_at']
        read_only_fields = fields

    def get_actor_name(self, obj) -> str:
        return _user_label(obj.actor)

    def get_actor_email(self, obj) -> str:
        return getattr(obj.actor, 'email', '') if obj.actor else ''
