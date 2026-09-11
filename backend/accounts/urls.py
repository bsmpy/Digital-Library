from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    AdminLoginView,
    ChangePasswordView,
    ForgotPasswordView,
    HemisStudentLoginView,
    LoginView,
    MeView,
    ProfileView,
    RefreshView,
    RegisterView,
    ResetPasswordConfirmView,
    StaffUserViewSet,
    UniversityListView,
)

router = DefaultRouter()
router.register('staff-users', StaffUserViewSet, basename='staff-users')

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('hemis/universities/', UniversityListView.as_view(), name='hemis-universities'),
    path('hemis/student-login/', HemisStudentLoginView.as_view(), name='hemis-student-login'),
    path('admin-login/', AdminLoginView.as_view(), name='admin-login'),
    path('refresh/', RefreshView.as_view(), name='refresh'),
    path('me/', MeView.as_view(), name='me'),
    path('profile/', ProfileView.as_view(), name='profile'),
    path('change-password/', ChangePasswordView.as_view(), name='change-password'),
    path('forgot-password/', ForgotPasswordView.as_view(), name='forgot-password'),
    path('reset-password/', ResetPasswordConfirmView.as_view(), name='reset-password'),
    path('', include(router.urls)),
]
