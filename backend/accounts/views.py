from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.db.models import Q
from django.db.models import IntegerField
from django.db.models.functions import Cast
from datetime import date, datetime
from urllib.parse import urljoin
from rest_framework import generics, permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import AuthenticationFailed, PermissionDenied
from rest_framework.response import Response
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.views import APIView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer, TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from drf_spectacular.utils import OpenApiResponse, extend_schema, inline_serializer

import requests
import secrets

from .models import PasswordResetCode, STAFF_ROLES, University, UserRole
from catalog.audit import log_admin_action
from .permissions import IsDeveloper, IsSuperAdminOrDeveloper
from .serializers import (
    ChangePasswordSerializer,
    ForgotPasswordSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    ResetPasswordConfirmSerializer,
    StaffUserCreateUpdateSerializer,
    StaffUserSerializer,
    UniversitySerializer,
    UserSerializer,
)

User = get_user_model()


def _library_token_response(user, extra=None, request=None):
    refresh = RefreshToken.for_user(user)
    data = {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
        'user': UserSerializer(user, context={'request': request}).data,
    }
    if extra:
        data.update(extra)
    return data


def _pick_first(*values):
    for value in values:
        if value is None:
            continue
        if isinstance(value, str):
            if value.strip():
                return value.strip()
            continue
        if isinstance(value, (int, float)):
            text = str(value).strip()
            if text and text not in {'0', '0.0'}:
                return text
    return ''


def _split_full_name(full_name):
    parts = [item for item in str(full_name or '').replace(',', ' ').split() if item]
    if not parts:
        return '', '', ''
    if len(parts) == 1:
        return parts[0], '', ''
    if len(parts) == 2:
        return parts[1], parts[0], ''
    return parts[1], parts[0], ' '.join(parts[2:])


def _external_user_email(prefix, external_id, profile):
    email = _pick_first(profile.get('email'), profile.get('mail'), profile.get('email_address'))
    if email:
        return User.objects.normalize_email(email.lower())
    safe_id = str(external_id or secrets.token_hex(8)).strip().replace(' ', '-').lower()
    return f'{prefix}-{safe_id}@hemis.local'


def _parse_birth_date(value):
    if not value:
        return None
    if isinstance(value, date) and not isinstance(value, datetime):
        return value
    if isinstance(value, datetime):
        return value.date()

    text = str(value).strip()
    if not text or text in {'0', 'None', 'null'}:
        return None

    if text.isdigit():
        if len(text) == 8:
            for fmt in ('%Y%m%d', '%d%m%Y'):
                try:
                    return datetime.strptime(text, fmt).date()
                except ValueError:
                    pass
        try:
            number = int(text)
            if number > 10_000_000_000:
                number = number / 1000
            parsed = datetime.fromtimestamp(number).date()
            if 1900 <= parsed.year <= 2100:
                return parsed
        except (ValueError, OSError, OverflowError):
            pass

    for fmt in ('%Y-%m-%d', '%d.%m.%Y', '%d-%m-%Y', '%d/%m/%Y', '%m/%d/%Y'):
        try:
            return datetime.strptime(text[:10], fmt).date()
        except ValueError:
            continue
    return None


def _normalize_hemis_image(base_url, value):
    image = _pick_first(value)
    if not image:
        return ''
    if image.startswith(('http://', 'https://')):
        return image
    return urljoin(f'{base_url.rstrip()}/', image.lstrip('/'))


def _extract_name(value):
    if isinstance(value, dict):
        for key in ('name', 'full_name', 'title', 'label', 'short_name', 'code'):
            picked = _pick_first(value.get(key))
            if picked:
                return picked
        return ''
    return _pick_first(value)


def _extract_nested_name(profile, *keys):
    for key in keys:
        if key in profile:
            value = _extract_name(profile.get(key))
            if value:
                return value
    return ''


def _extract_gender(profile):
    value = _extract_nested_name(profile, 'gender', 'sex', 'genderName', 'gender_name', 'jins')
    if value:
        normalized = value.strip().lower()
        if normalized in {'1', 'male', 'erkak', 'm'}:
            return 'Erkak'
        if normalized in {'2', 'female', 'ayol', 'f'}:
            return 'Ayol'
        return value
    return ''


def _hemis_common_fields(profile, hemis_role):
    return {
        'hemis_role': hemis_role,
        'student_id_number': _pick_first(profile.get('student_id_number'), profile.get('employee_id_number'), profile.get('employee_id'), profile.get('login'))[:80],
        'passport_pin': _pick_first(profile.get('passport_pin'), profile.get('pinfl'), profile.get('jshshir'))[:32],
        'gender': _extract_gender(profile)[:80],
        'faculty_name': _extract_nested_name(profile, 'faculty')[:255],
        'specialty_name': _extract_nested_name(profile, 'specialty', 'direction', 'department')[:255],
        'group_name': _extract_nested_name(profile, 'group')[:255],
        'education_lang_name': _extract_nested_name(profile, 'educationLang', 'education_lang')[:120],
        'education_form_name': _extract_nested_name(profile, 'educationForm', 'education_form')[:120],
        'education_type_name': _extract_nested_name(profile, 'educationType', 'education_type')[:120],
        'level_name': _extract_nested_name(profile, 'level')[:120],
        'semester_name': _extract_nested_name(profile, 'semester')[:120],
        'student_status_name': _extract_nested_name(profile, 'studentStatus', 'student_status', 'status')[:120],
        'department_name': _extract_nested_name(profile, 'department', 'faculty')[:255],
        'position_name': _extract_nested_name(profile, 'position', 'employeeStatus', 'staffPosition')[:255],
    }


def _get_or_create_external_user(
    prefix,
    external_id,
    profile,
    first_name='',
    last_name='',
    middle_name='',
    birth_date=None,
    external_avatar_url='',
    extra_fields=None,
):
    # HEMIS statistics must count one real cabinet only once.
    # Therefore we first search by (auth_provider + external_id), not by email.
    # If the same student/teacher signs in again, this updates the old local row.
    external_id_text = str(external_id or '').strip()[:120]
    email = _external_user_email(prefix, external_id_text, profile)
    user = None
    if external_id_text:
        user = User.objects.filter(auth_provider=prefix, external_id=external_id_text).first()

    if not user:
        user = User.objects.filter(email__iexact=email).first()

    if user and user.role != UserRole.USER:
        safe_id = str(external_id_text or secrets.token_hex(8)).strip().replace(' ', '-').lower()
        email = f'{prefix}-{safe_id}@hemis.local'
        user = User.objects.filter(auth_provider=prefix, external_id=external_id_text).first() or User.objects.filter(email__iexact=email).first()

    defaults = {
        'first_name': first_name[:150],
        'last_name': last_name[:150],
        'middle_name': middle_name[:150],
        'birth_date': birth_date,
        'external_avatar_url': external_avatar_url,
        'auth_provider': prefix,
        'external_id': external_id_text,
        'role': UserRole.USER,
        'is_staff': False,
        'is_superuser': False,
    }
    if extra_fields:
        defaults.update({key: value for key, value in extra_fields.items() if hasattr(User, key)})
    if not user:
        user = User.objects.create_user(
            email=email,
            password=secrets.token_urlsafe(24),
            **defaults,
        )
    else:
        changed = False
        # If first sign-in used a generated local email and later HEMIS returns a real one,
        # safely replace it without creating a second counted user.
        if email and user.email.lower().endswith('@hemis.local') and not User.objects.filter(email__iexact=email).exclude(pk=user.pk).exists():
            user.email = email
            user.username = email
            changed = True
        for key, value in defaults.items():
            if key in ['role', 'is_staff', 'is_superuser'] and user.role != UserRole.USER:
                continue
            if value not in [None, ''] and getattr(user, key) != value:
                setattr(user, key, value)
                changed = True
        if user.role == UserRole.USER and (user.is_staff or user.is_superuser):
            user.is_staff = False
            user.is_superuser = False
            changed = True
        if changed:
            if not user.username:
                user.username = user.email
            user.save()
    return user


def _parse_hemis_response(response, fallback_error='HEMIS login failed.'):
    try:
        data = response.json()
    except ValueError:
        return None, 'HEMIS server returned a non-JSON response.'
    if response.status_code >= 400 or data.get('success') is False:
        return None, data.get('error') or data.get('message') or fallback_error
    return data, ''


class UniversityListView(generics.ListAPIView):
    """Public directory of HEMIS universities available for student login."""

    permission_classes = [permissions.AllowAny]
    serializer_class = UniversitySerializer
    pagination_class = None

    def get_queryset(self):
        # Codes are numeric strings (301, 302, …); sort them numerically so the
        # dropdown runs from the lowest code to the highest, not lexicographically.
        qs = (
            University.objects.filter(is_active=True)
            .exclude(student_link='')
            .annotate(code_num=Cast('code', IntegerField()))
            .order_by('code_num', 'name')
        )
        search = (self.request.query_params.get('search') or '').strip()
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(code__icontains=search))
        return qs


@extend_schema(
    request=inline_serializer('HemisStudentLoginRequest', {
        'university': serializers.CharField(),
        'login': serializers.CharField(),
        'password': serializers.CharField(),
    }),
    responses=OpenApiResponse(description='JWT pair plus the library user profile.'),
)
class HemisStudentLoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'login'

    def post(self, request):
        login = request.data.get('login') or request.data.get('student_id') or request.data.get('student_id_number')
        password = request.data.get('password')
        university_code = str(request.data.get('university') or request.data.get('university_code') or '').strip()
        if not login or not password:
            return Response({'detail': 'Login and password are required.'}, status=status.HTTP_400_BAD_REQUEST)
        if not university_code:
            return Response({'detail': 'University is required.'}, status=status.HTTP_400_BAD_REQUEST)

        university = University.objects.filter(code=university_code, is_active=True).first()
        if not university or not university.student_api_base:
            return Response({'detail': 'Selected university is not available.'}, status=status.HTTP_400_BAD_REQUEST)
        base_url = university.student_api_base.rstrip('/')
        try:
            hemis_login = int(login) if str(login).isdigit() else login
            auth_response = requests.post(
                f'{base_url}/v1/auth/login',
                json={'login': hemis_login, 'password': password},
                timeout=settings.HEMIS_TIMEOUT,
            )
            auth_data, error = _parse_hemis_response(auth_response, 'HEMIS student login failed.')
            if error:
                return Response({'detail': error}, status=status.HTTP_401_UNAUTHORIZED)

            token = (auth_data.get('data') or {}).get('token')
            if not token:
                return Response({'detail': 'HEMIS token was not returned.'}, status=status.HTTP_400_BAD_REQUEST)

            profile_response = requests.get(
                f'{base_url}/v1/account/me',
                headers={'Authorization': f'Bearer {token}'},
                timeout=settings.HEMIS_TIMEOUT,
            )
            profile_data, error = _parse_hemis_response(profile_response, 'Failed to load HEMIS student profile.')
            if error:
                return Response({'detail': error}, status=status.HTTP_400_BAD_REQUEST)
        except requests.RequestException:
            return Response({'detail': 'HEMIS service is unavailable. Please try again later.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        profile = profile_data.get('data') or {}
        external_id = profile.get('id') or profile.get('student_id_number') or login
        first_name = _pick_first(profile.get('first_name'))
        last_name = _pick_first(profile.get('second_name'), profile.get('last_name'))
        middle_name = _pick_first(profile.get('third_name'), profile.get('middle_name'))
        if not first_name and not last_name:
            first_name, last_name, middle_name = _split_full_name(profile.get('full_name') or profile.get('short_name'))

        hemis_fields = _hemis_common_fields(profile, 'STUDENT')
        hemis_fields['university_code'] = university.code[:20]
        hemis_fields['university_name'] = university.name[:255]

        user = _get_or_create_external_user(
            'hemis-student', external_id, profile,
            first_name=first_name,
            last_name=last_name,
            middle_name=middle_name,
            birth_date=_parse_birth_date(profile.get('birth_date')),
            external_avatar_url=_normalize_hemis_image(base_url, profile.get('image') or profile.get('avatar') or profile.get('photo')),
            extra_fields=hemis_fields,
        )
        return Response(_library_token_response(user, {
            'hemis': {
                'type': 'student',
                'external_id': str(external_id),
                'university': university.code,
            }
        }, request=request))


class LibraryTokenSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['email'] = user.email
        token['username'] = user.username
        token['role'] = user.role
        token['full_name'] = user.full_name
        return token

    def _authenticate_user(self, attrs):
        identifier = (attrs.get('email') or attrs.get('username') or '').strip()
        password = attrs.get('password')
        if not identifier or not password:
            raise AuthenticationFailed('Login or email and password are required.')

        user = User.objects.filter(Q(email__iexact=identifier) | Q(username__iexact=identifier)).first()
        if not user or not user.check_password(password):
            raise AuthenticationFailed('No active account found with the given credentials.')
        if not user.is_active:
            raise AuthenticationFailed('User account is disabled.')
        self.user = user
        return user

    def validate(self, attrs):
        user = self._authenticate_user(attrs)
        if user.role in STAFF_ROLES:
            raise PermissionDenied('Admin accounts can sign in only from the admin panel.')
        refresh = self.get_token(user)
        data = {'refresh': str(refresh), 'access': str(refresh.access_token)}
        data['user'] = UserSerializer(user, context={'request': self.context.get('request')}).data
        return data


class AdminTokenSerializer(LibraryTokenSerializer):
    def validate(self, attrs):
        user = self._authenticate_user(attrs)
        if user.role not in STAFF_ROLES:
            raise PermissionDenied('This account does not have admin panel access.')
        refresh = self.get_token(user)
        data = {'refresh': str(refresh), 'access': str(refresh.access_token)}
        data['user'] = UserSerializer(user, context={'request': self.context.get('request')}).data
        return data


class LoginView(TokenObtainPairView):
    serializer_class = LibraryTokenSerializer
    throttle_scope = 'login'


class AdminLoginView(TokenObtainPairView):
    serializer_class = AdminTokenSerializer
    throttle_scope = 'login'


@extend_schema(
    request=inline_serializer('TokenRefreshRequest', {'refresh': serializers.CharField()}),
    responses=inline_serializer('TokenRefreshResponse', {'access': serializers.CharField()}),
)
class RefreshView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = TokenRefreshSerializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except Exception:
            return Response(
                {'detail': 'Session expired. Please sign in again.', 'code': 'session_expired'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return Response(serializer.validated_data)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


@extend_schema(responses=UserSerializer)
class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user, context={'request': request}).data)


@extend_schema(request=ProfileUpdateSerializer, responses=UserSerializer)
class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user, context={'request': request}).data)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user, context={'request': request}).data)

    def put(self, request):
        serializer = ProfileUpdateSerializer(request.user, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user, context={'request': request}).data)


@extend_schema(request=ChangePasswordSerializer, responses=OpenApiResponse(description='Password changed.'))
class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save(update_fields=['password'])
        return Response({'detail': 'Password changed successfully.'})


@extend_schema(request=ForgotPasswordSerializer, responses=OpenApiResponse(description='Verification code sent when the e-mail exists.'))
class ForgotPasswordView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'password-reset'

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].lower()
        user = User.objects.filter(email=email).first()
        if user:
            PasswordResetCode.objects.filter(user=user, is_used=False).update(is_used=True)
            code = PasswordResetCode.generate_code()
            PasswordResetCode.objects.create(user=user, code=code)
            send_mail(
                subject='BSM Digital Library: password reset code',
                message=f'Your confirmation code: {code}\n\n{settings.FRONTEND_URL}',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                fail_silently=True,
            )
        return Response({'detail': 'If this email exists, a verification code has been sent.'})


@extend_schema(request=ResetPasswordConfirmSerializer, responses=OpenApiResponse(description='Password updated.'))
class ResetPasswordConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'password-reset'

    def post(self, request):
        serializer = ResetPasswordConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].lower()
        code = serializer.validated_data['code']
        password = serializer.validated_data['password']

        user = User.objects.filter(email=email).first()
        if not user:
            return Response({'detail': 'Invalid email or code.'}, status=status.HTTP_400_BAD_REQUEST)

        reset_code = PasswordResetCode.objects.filter(user=user, code=code, is_used=False).order_by('-created_at').first()
        if not reset_code or reset_code.is_expired():
            return Response({'detail': 'Invalid or expired code.'}, status=status.HTTP_400_BAD_REQUEST)

        reset_code.is_used = True
        reset_code.save(update_fields=['is_used'])
        user.set_password(password)
        user.save(update_fields=['password'])
        return Response({'detail': 'Password updated successfully.'})


class StaffUserViewSet(viewsets.ModelViewSet):
    parser_classes = [MultiPartParser, FormParser]
    queryset = User.objects.exclude(role=UserRole.USER).select_related('created_by', 'updated_by').order_by('-date_joined')
    permission_classes = [permissions.IsAuthenticated, IsSuperAdminOrDeveloper]

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return StaffUserCreateUpdateSerializer
        return StaffUserSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        q = self.request.query_params.get('search')
        requester = self.request.user

        if requester.role == UserRole.SUPER_ADMIN:
            qs = qs.exclude(role=UserRole.DEVELOPER)
        elif requester.role != UserRole.DEVELOPER:
            qs = qs.none()

        if q:
            qs = qs.filter(
                Q(first_name__icontains=q) |
                Q(last_name__icontains=q) |
                Q(middle_name__icontains=q) |
                Q(username__icontains=q) |
                Q(email__icontains=q) |
                Q(role__icontains=q)
            )
        return qs

    def perform_create(self, serializer):
        instance = serializer.save()
        log_admin_action(self.request.user, 'CREATE', instance=instance, object_type='StaffUser')

    def perform_update(self, serializer):
        instance = serializer.save()
        log_admin_action(self.request.user, 'UPDATE', instance=instance, object_type='StaffUser')

    def perform_destroy(self, instance):
        requester = self.request.user
        if instance.pk == requester.pk:
            raise PermissionDenied('You cannot delete your own account.')
        if requester.role == UserRole.SUPER_ADMIN and instance.role in [UserRole.SUPER_ADMIN, UserRole.DEVELOPER]:
            raise PermissionDenied('Super admins cannot delete SUPER_ADMIN or DEVELOPER users.')
        if requester.role != UserRole.DEVELOPER and instance.role == UserRole.DEVELOPER:
            raise PermissionDenied('Only developers can delete developer users.')
        log_admin_action(requester, 'DELETE', instance=instance, object_type='StaffUser', object_label=str(instance))
        instance.delete()

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated, IsDeveloper])
    def developers(self, request):
        users = User.objects.filter(role=UserRole.DEVELOPER)
        return Response(StaffUserSerializer(users, many=True, context={'request': request}).data)
