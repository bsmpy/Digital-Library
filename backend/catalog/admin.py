from django.contrib import admin
from .models import Book, BookOpenEvent, ContactInfo, ContactMessage, DownloadEvent, FavoriteBook, Genre, SitePageContent


@admin.register(Genre)
class GenreAdmin(admin.ModelAdmin):
    list_display = ('name_uz', 'slug', 'created_at')
    search_fields = ('name_uz', 'name_ru', 'name_en', 'slug')


@admin.register(Book)
class BookAdmin(admin.ModelAdmin):
    list_display = ('title_uz', 'author', 'genre', 'open_count', 'download_count', 'favorites_count', 'created_at')
    search_fields = ('title_uz', 'title_ru', 'title_en', 'author')
    list_filter = ('genre', 'created_at')

    def favorites_count(self, obj):
        return obj.favorites.count()



@admin.register(FavoriteBook)
class FavoriteBookAdmin(admin.ModelAdmin):
    list_display = ('book', 'user', 'created_at')
    search_fields = ('book__title_uz', 'book__title_ru', 'book__title_en', 'user__email')
    list_filter = ('created_at',)


@admin.register(BookOpenEvent)
class BookOpenEventAdmin(admin.ModelAdmin):
    list_display = ('book', 'user', 'created_at')


@admin.register(DownloadEvent)
class DownloadEventAdmin(admin.ModelAdmin):
    list_display = ('book', 'user', 'created_at')


@admin.register(ContactInfo)
class ContactInfoAdmin(admin.ModelAdmin):
    list_display = ('email', 'phone', 'updated_at')


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ('first_name', 'last_name', 'email', 'subject', 'is_read', 'created_at')
    search_fields = ('first_name', 'last_name', 'email', 'subject', 'message')
    list_filter = ('is_read', 'created_at')


@admin.register(SitePageContent)
class SitePageContentAdmin(admin.ModelAdmin):
    list_display = ('key', 'title_uz', 'is_active', 'updated_at')
    list_filter = ('is_active', 'key')
    search_fields = ('title_uz', 'title_ru', 'title_en', 'content_uz', 'content_ru', 'content_en')
