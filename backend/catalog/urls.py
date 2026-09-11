from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import AdminActivityLogViewSet, AdminStatsView, BookViewSet, ContactInfoView, ContactMessageViewSet, GenreViewSet, SitePageContentViewSet

router = DefaultRouter()
router.register('genres', GenreViewSet, basename='genre')
router.register('books', BookViewSet, basename='book')
router.register('contact-messages', ContactMessageViewSet, basename='contact-message')
router.register('pages', SitePageContentViewSet, basename='site-page')
router.register('admin/activity-logs', AdminActivityLogViewSet, basename='admin-activity-log')

urlpatterns = [
    path('admin/stats/', AdminStatsView.as_view(), name='admin-stats'),
    path('contact-info/', ContactInfoView.as_view(), name='contact-info'),
    path('', include(router.urls)),
]
