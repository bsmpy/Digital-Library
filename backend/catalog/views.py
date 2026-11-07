from pathlib import Path

from django.contrib.auth import get_user_model
from django.db.models import Case, Count, Q, Sum, Value, When
from django.http import FileResponse, Http404
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import OpenApiResponse, extend_schema

from accounts.models import UserRole
from accounts.permissions import IsAdminOrAbove, IsBookManagerOrAbove, IsDeveloper
from .audit import log_admin_action
from .models import AdminActivityLog, Book, BookOpenEvent, ContactInfo, ContactMessage, DownloadEvent, FavoriteBook, Genre, SitePageContent
from .serializers import (
    AdminActivityLogSerializer,
    BookCreateUpdateSerializer,
    BookDetailSerializer,
    BookListSerializer,
    ContactInfoSerializer,
    ContactMessageAdminSerializer,
    ContactMessageSerializer,
    GenreSerializer,
    SitePageContentSerializer,
)
from .utils import get_auto_description_map, get_lang, sync_book_files_and_descriptions

User = get_user_model()

HEMIS_AUTH_PROVIDERS = ['hemis-student', 'hemis-tutor']


def count_unique_hemis_users(provider=None):
    providers = [provider] if provider else HEMIS_AUTH_PROVIDERS
    return (
        User.objects
        .filter(auth_provider__in=providers)
        .exclude(external_id='')
        .values('auth_provider', 'external_id')
        .distinct()
        .count()
    )


def paginate_queryset_response(view, queryset, serializer_class, request, lang=None):
    page = view.paginate_queryset(queryset)
    serializer = serializer_class(
        page if page is not None else queryset,
        many=True,
        context={'request': request, 'lang': lang or get_lang(request)},
    )
    if page is not None:
        return view.get_paginated_response(serializer.data)
    return Response(serializer.data)


class GenreViewSet(viewsets.ModelViewSet):
    serializer_class = GenreSerializer

    def get_queryset(self):
        queryset = Genre.objects.select_related('created_by', 'updated_by').annotate(books_count=Count('books', distinct=True))
        q = self.request.query_params.get('search', '').strip()
        if q:
            queryset = queryset.filter(
                Q(name_uz__icontains=q) |
                Q(name_ru__icontains=q) |
                Q(name_en__icontains=q) |
                Q(slug__icontains=q) |
                Q(icon__icontains=q)
            )
        return queryset.order_by('name_uz')

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS or self.action == 'featured':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsBookManagerOrAbove()]

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['lang'] = get_lang(self.request)
        return context

    def perform_create(self, serializer):
        instance = serializer.save(created_by=self.request.user, updated_by=self.request.user)
        log_admin_action(self.request.user, 'CREATE', instance=instance)

    def perform_update(self, serializer):
        instance = serializer.save(updated_by=self.request.user)
        log_admin_action(self.request.user, 'UPDATE', instance=instance)

    def perform_destroy(self, instance):
        log_admin_action(self.request.user, 'DELETE', instance=instance, object_label=str(instance))
        instance.delete()

    @action(detail=False, methods=['get'])
    def featured(self, request):
        queryset = self.get_queryset().order_by('-books_count', 'name_uz')[:14]
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)


class BookViewSet(viewsets.ModelViewSet):
    queryset = Book.objects.select_related('genre', 'created_by', 'updated_by').annotate(favorite_count=Count('favorites', distinct=True)).all().order_by('-created_at')
    parser_classes = [MultiPartParser, FormParser]

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return BookCreateUpdateSerializer
        if self.action == 'retrieve':
            return BookDetailSerializer
        return BookListSerializer

    def get_permissions(self):
        if self.action in [
            'list', 'retrieve', 'read', 'download', 'track_open', 'track_download',
            'home', 'latest', 'popular', 'filters', 'related', 'stats', 'genre_stats'
        ]:
            return [permissions.AllowAny()]
        if self.action in ['favorite', 'favorites']:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated(), IsBookManagerOrAbove()]

    def get_queryset(self):
        qs = super().get_queryset()
        q = self.request.query_params.get('search')
        genre = self.request.query_params.get('genre')
        ordering = self.request.query_params.get('ordering', 'newest')
        year = self.request.query_params.get('year')
        author = self.request.query_params.get('author')

        if q:
            qs = qs.filter(
                Q(title_uz__icontains=q) | Q(title_ru__icontains=q) | Q(title_en__icontains=q) |
                Q(author__icontains=q) |
                Q(description_uz__icontains=q) | Q(description_ru__icontains=q) | Q(description_en__icontains=q) |
                Q(genre__name_uz__icontains=q) | Q(genre__name_ru__icontains=q) | Q(genre__name_en__icontains=q)
            )
        if genre and genre != 'all':
            if str(genre).isdigit():
                qs = qs.filter(genre_id=genre)
            else:
                qs = qs.filter(genre__slug=genre)
        if year and str(year).isdigit():
            qs = qs.filter(published_year=year)
        if author:
            qs = qs.filter(author__icontains=author)

        if ordering == 'popular':
            qs = qs.order_by('-download_count', '-open_count', '-rating', '-created_at')
        elif ordering == 'rating':
            qs = qs.order_by('-rating', '-download_count', '-created_at')
        elif ordering == 'name':
            qs = qs.order_by('title_uz')
        elif ordering == 'oldest':
            qs = qs.order_by('created_at')
        else:
            qs = qs.order_by('-created_at')
        return qs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['lang'] = get_lang(self.request)
        return context

    @action(detail=False, methods=['get'], url_path='genre-stats')
    def genre_stats(self, request):
        genres = (
            Genre.objects
            .select_related('created_by', 'updated_by')
            .annotate(books_count=Count('books', distinct=True))
            .order_by('-books_count', 'name_uz')
        )
        serializer = GenreSerializer(
            genres,
            many=True,
            context={'request': request, 'lang': get_lang(request)},
        )
        return Response({
            'total': Book.objects.count(),
            'without_genre': Book.objects.filter(genre__isnull=True).count(),
            'genres': serializer.data,
        })

    def perform_create(self, serializer):
        instance = serializer.save(created_by=self.request.user, updated_by=self.request.user)
        log_admin_action(self.request.user, 'CREATE', instance=instance)

    def perform_update(self, serializer):
        instance = serializer.save(updated_by=self.request.user)
        log_admin_action(self.request.user, 'UPDATE', instance=instance)

    def perform_destroy(self, instance):
        log_admin_action(self.request.user, 'DELETE', instance=instance, object_label=str(instance))
        instance.delete()

    @action(detail=False, methods=['get'])
    def home(self, request):
        genre = request.query_params.get('genre', 'all')
        books = Book.objects.select_related('genre', 'created_by', 'updated_by').annotate(favorite_count=Count('favorites', distinct=True))
        if genre and genre != 'all':
            books = books.filter(genre__slug=genre)
        books = books.order_by('-created_at')[:12]
        serializer = BookListSerializer(books, many=True, context={'request': request, 'lang': get_lang(request)})
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def latest(self, request):
        queryset = Book.objects.select_related('genre', 'created_by', 'updated_by').annotate(favorite_count=Count('favorites', distinct=True)).order_by('-created_at')
        return paginate_queryset_response(self, queryset, BookListSerializer, request)

    @action(detail=False, methods=['get'])
    def popular(self, request):
        queryset = Book.objects.select_related('genre', 'created_by', 'updated_by').annotate(favorite_count=Count('favorites', distinct=True)).order_by('-download_count', '-open_count', '-rating', '-created_at')
        return paginate_queryset_response(self, queryset, BookListSerializer, request)

    @action(detail=False, methods=['get'])
    def filters(self, request):
        genres = Genre.objects.annotate(books_count=Count('books', distinct=True)).order_by('-books_count', 'name_uz')
        authors = list(Book.objects.exclude(author='').values_list('author', flat=True).distinct().order_by('author'))
        years = list(Book.objects.values_list('published_year', flat=True).distinct().order_by('-published_year'))
        return Response({
            'genres': GenreSerializer(genres, many=True, context={'request': request, 'lang': get_lang(request)}).data,
            'authors': authors,
            'years': years,
            'orderings': [
                {'value': 'newest', 'label': 'Newest'},
                {'value': 'oldest', 'label': 'Oldest'},
                {'value': 'popular', 'label': 'Popular'},
                {'value': 'rating', 'label': 'Rating'},
                {'value': 'name', 'label': 'Name'},
            ],
        })

    @action(detail=False, methods=['get'])
    def related(self, request):
        book_id = request.query_params.get('book_id')
        if not book_id or not str(book_id).isdigit():
            return Response({'detail': 'book_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            book = Book.objects.select_related('genre').annotate(favorite_count=Count('favorites', distinct=True)).get(pk=book_id)
        except Book.DoesNotExist:
            return Response({'detail': 'Book not found.'}, status=status.HTTP_404_NOT_FOUND)

        queryset = Book.objects.select_related('genre').annotate(favorite_count=Count('favorites', distinct=True)).exclude(pk=book.pk)
        if book.genre_id:
            queryset = queryset.filter(genre_id=book.genre_id)
        queryset = queryset.order_by('-rating', '-download_count', '-created_at')[:8]
        serializer = BookListSerializer(queryset, many=True, context={'request': request, 'lang': get_lang(request)})
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        hemis_users = count_unique_hemis_users()
        data = {
            'books': Book.objects.count(),
            'users': User.objects.count(),
            'hemis_users': hemis_users,
            'hemis_students': count_unique_hemis_users('hemis-student'),
            'hemis_tutors': count_unique_hemis_users('hemis-tutor'),
            'authors': Book.objects.values('author').distinct().count(),
            'downloads': Book.objects.aggregate(total=Sum('download_count'))['total'] or 0,
            'genres': Genre.objects.count(),
            'opens': Book.objects.aggregate(total=Sum('open_count'))['total'] or 0,
            'favorites': FavoriteBook.objects.count(),
        }
        return Response(data)

    @action(detail=True, methods=['get', 'post'])
    def track_open(self, request, pk=None):
        book = self.get_object()
        book.open_count += 1
        book.save(update_fields=['open_count'])
        BookOpenEvent.objects.create(
            book=book,
            user=request.user if request.user.is_authenticated else None,
        )
        return Response({'detail': 'Open tracked.', 'open_count': book.open_count})

    @action(detail=True, methods=['get', 'post'])
    def track_download(self, request, pk=None):
        book = self.get_object()
        book.download_count += 1
        book.save(update_fields=['download_count'])
        DownloadEvent.objects.create(
            book=book,
            user=request.user if request.user.is_authenticated else None,
        )
        return Response({'detail': 'Download tracked.', 'download_count': book.download_count})

    @action(detail=True, methods=['post', 'delete'])
    def favorite(self, request, pk=None):
        book = self.get_object()
        favorite = FavoriteBook.objects.filter(book=book, user=request.user).first()

        if request.method == 'DELETE':
            if favorite:
                favorite.delete()
            is_favorite = False
        else:
            if favorite:
                favorite.delete()
                is_favorite = False
            else:
                FavoriteBook.objects.create(book=book, user=request.user)
                is_favorite = True

        favorite_count = FavoriteBook.objects.filter(book=book).count()
        return Response({
            'book_id': book.id,
            'is_favorite': is_favorite,
            'favorite_count': favorite_count,
        })

    @action(detail=False, methods=['get'])
    def favorites(self, request):
        # Annotating Count('favorites') on a queryset that is also filtered by
        # favorites__user reuses the same join, so every book would report a
        # favorite_count of 1. Resolve the user's book ids first, then count.
        book_ids = list(
            FavoriteBook.objects
            .filter(user=request.user)
            .order_by('-created_at')
            .values_list('book_id', flat=True)
        )
        queryset = (
            Book.objects
            .select_related('genre', 'created_by', 'updated_by')
            .filter(pk__in=book_ids)
            .annotate(favorite_count=Count('favorites', distinct=True))
        )
        order = Case(*[When(pk=pk, then=Value(index)) for index, pk in enumerate(book_ids)], default=Value(len(book_ids)))
        queryset = queryset.order_by(order, '-created_at')
        return paginate_queryset_response(self, queryset, BookListSerializer, request)

    @action(detail=True, methods=['get'])
    def read(self, request, pk=None):
        book = self.get_object()
        if not book.preview_pdf:
            raise Http404('Book PDF not found.')

        file_to_open = book.preview_pdf
        filename = f'{book.id}-book.pdf'

        if not book.teacher_permission:
            if not book.limited_preview_pdf:
                sync_book_files_and_descriptions(book, regenerate_preview=True)
                book.refresh_from_db()
            if not book.limited_preview_pdf:
                raise Http404('Limited preview PDF not found.')
            file_to_open = book.limited_preview_pdf
            filename = f'{book.id}-preview-6-pages.pdf'

        response = FileResponse(file_to_open.open('rb'), content_type='application/pdf')
        response['Content-Disposition'] = f'inline; filename="{filename}"'
        return response

    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        book = self.get_object()
        if not book.preview_pdf:
            raise Http404('Book PDF not found.')
        if not book.teacher_permission:
            return Response(
                {'detail': get_auto_description_map(False)[get_lang(request)]},
                status=status.HTTP_403_FORBIDDEN,
            )

        book.download_count += 1
        book.save(update_fields=['download_count'])
        DownloadEvent.objects.create(
            book=book,
            user=request.user if request.user.is_authenticated else None,
        )

        filename = Path(book.preview_pdf.name).name or f'{book.id}-book.pdf'
        response = FileResponse(book.preview_pdf.open('rb'), content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response


class SitePageContentViewSet(viewsets.ModelViewSet):
    queryset = SitePageContent.objects.select_related('created_by', 'updated_by').all().order_by('key')
    serializer_class = SitePageContentSerializer
    lookup_field = 'key'

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrAbove()]

    def get_queryset(self):
        qs = super().get_queryset()
        if self.request.method in permissions.SAFE_METHODS and not (self.request.user and self.request.user.is_authenticated and self.request.user.role in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DEVELOPER]):
            qs = qs.filter(is_active=True)
        return qs

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['lang'] = get_lang(self.request)
        return context

    def perform_create(self, serializer):
        instance = serializer.save(created_by=self.request.user, updated_by=self.request.user)
        log_admin_action(self.request.user, 'CREATE', instance=instance)

    def perform_update(self, serializer):
        instance = serializer.save(updated_by=self.request.user)
        log_admin_action(self.request.user, 'UPDATE', instance=instance)

    def perform_destroy(self, instance):
        log_admin_action(self.request.user, 'DELETE', instance=instance, object_label=str(instance))
        instance.delete()


@extend_schema(request=ContactInfoSerializer, responses=ContactInfoSerializer)
class ContactInfoView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        instance = ContactInfo.objects.select_related('created_by', 'updated_by').order_by('-updated_at').first()
        if instance:
            serializer = ContactInfoSerializer(instance, context={'request': request, 'lang': get_lang(request)})
            return Response(serializer.data)
        return Response({
            'id': None,
            'email': '',
            'phone': '',
            'address_uz': '',
            'address_ru': '',
            'address_en': '',
            'address': '',
            'working_hours_uz': '',
            'working_hours_ru': '',
            'working_hours_en': '',
            'working_hours': '',
            'telegram': '',
            'instagram': '',
            'facebook': '',
            'youtube': '',
        })

    def post(self, request):
        if not request.user.is_authenticated or request.user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DEVELOPER]:
            return Response({'detail': 'Authentication credentials were not provided.'}, status=status.HTTP_401_UNAUTHORIZED)
        instance = ContactInfo.objects.order_by('-updated_at').first()
        payload = dict(request.data)
        serializer = ContactInfoSerializer(instance=instance, data=request.data, partial=bool(instance), context={'request': request, 'lang': get_lang(request)})
        serializer.is_valid(raise_exception=True)
        if instance:
            saved = serializer.save(updated_by=request.user)
            action = 'UPDATE'
        else:
            saved = serializer.save(created_by=request.user, updated_by=request.user)
            action = 'CREATE'
        log_admin_action(request.user, action, instance=saved, details={'fields': list(payload.keys())})
        return Response(serializer.data)


class ContactMessageViewSet(viewsets.ModelViewSet):
    queryset = ContactMessage.objects.all().order_by('is_read', '-created_at')

    def get_serializer_class(self):
        if self.request.user.is_authenticated and self.request.user.role in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DEVELOPER]:
            return ContactMessageAdminSerializer
        return ContactMessageSerializer

    throttle_scope = 'contact'

    def get_throttles(self):
        # Only the public create endpoint is rate limited; admins read freely.
        if self.action == 'create':
            return super().get_throttles()
        return []

    def get_permissions(self):
        if self.action == 'create':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsAdminOrAbove()]

    def get_queryset(self):
        qs = super().get_queryset()
        q = self.request.query_params.get('search')
        is_read = self.request.query_params.get('is_read')
        if q:
            qs = qs.filter(
                Q(first_name__icontains=q) |
                Q(last_name__icontains=q) |
                Q(email__icontains=q) |
                Q(phone__icontains=q) |
                Q(subject__icontains=q) |
                Q(message__icontains=q)
            )
        if is_read in ['true', 'false']:
            qs = qs.filter(is_read=is_read == 'true')
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response({
            'detail': 'Message sent successfully.',
            'message': serializer.data,
        }, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        message = self.get_object()
        message.mark_read()
        serializer = ContactMessageAdminSerializer(message)
        return Response(serializer.data)


@extend_schema(responses=OpenApiResponse(description='Aggregated counters for the admin dashboard.'))
class AdminStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminOrAbove]

    def get(self, request):
        last_books = Book.objects.order_by('-created_at')[:5]
        serializer = BookListSerializer(last_books, many=True, context={'request': request, 'lang': get_lang(request)})
        return Response({
            'books': Book.objects.count(),
            'users': User.objects.count(),
            'hemis_users': count_unique_hemis_users(),
            'hemis_students': count_unique_hemis_users('hemis-student'),
            'hemis_tutors': count_unique_hemis_users('hemis-tutor'),
            'authors': Book.objects.values('author').distinct().count(),
            'downloads': Book.objects.aggregate(total=Sum('download_count'))['total'] or 0,
            'genres': Genre.objects.count(),
            'contact_messages': ContactMessage.objects.count(),
            'unread_contact_messages': ContactMessage.objects.filter(is_read=False).count(),
            'favorites': FavoriteBook.objects.count(),
            'last_books': serializer.data,
        })


class AdminActivityLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AdminActivityLogSerializer
    permission_classes = [permissions.IsAuthenticated, IsDeveloper]

    def get_queryset(self):
        qs = AdminActivityLog.objects.select_related('actor').all()
        object_type = self.request.query_params.get('object_type')
        action = self.request.query_params.get('action')
        q = self.request.query_params.get('search')
        if object_type:
            qs = qs.filter(object_type__iexact=object_type)
        if action:
            qs = qs.filter(action__iexact=action)
        if q:
            qs = qs.filter(Q(object_label__icontains=q) | Q(actor__email__icontains=q) | Q(actor__first_name__icontains=q) | Q(actor__last_name__icontains=q))
        return qs
