from __future__ import annotations

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import STAFF_ROLES, University, UserRole

User = get_user_model()


class UniversitySerializer(serializers.ModelSerializer):
    """Compact university record for the public student-login selector."""

    class Meta:
        model = University
        fields = ['code', 'name', 'student_link']


def _build_absolute_media_url(request, value):
    if not value:
        return ''
    try:
        url = value.url
    except Exception:
        return ''
    return request.build_absolute_uri(url) if request else url


def _initial(value):
    return (str(value or '').strip()[:1] or '').upper()


def format_user_short_name(user):
    last_name = (user.last_name or '').strip()
    first = _initial(user.first_name)
    middle = _initial(user.middle_name)
    initials = '.'.join([item for item in [first, middle] if item])
    if initials:
        initials = f'{initials}.'
    if last_name and initials:
        return f'{last_name} {initials}'
    return user.full_name or user.username or user.email


def _safe_user_label(user):
    if not user:
        return ''
    return user.username or format_user_short_name(user) or user.email


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    display_name = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'middle_name', 'birth_date',
            'avatar', 'avatar_url', 'external_avatar_url', 'auth_provider', 'external_id',
            'hemis_role', 'student_id_number', 'passport_pin', 'gender', 'faculty_name',
            'specialty_name', 'group_name', 'education_lang_name', 'education_form_name',
            'education_type_name', 'level_name', 'semester_name', 'student_status_name',
            'department_name', 'position_name', 'university_code', 'university_name',
            'role', 'full_name', 'display_name', 'date_joined'
        ]
        read_only_fields = [
            'id', 'role', 'date_joined', 'external_avatar_url', 'auth_provider', 'external_id',
            'hemis_role', 'student_id_number', 'passport_pin', 'gender', 'faculty_name',
            'specialty_name', 'group_name', 'education_lang_name', 'education_form_name',
            'education_type_name', 'level_name', 'semester_name', 'student_status_name',
            'department_name', 'position_name', 'university_code', 'university_name'
        ]

    def get_display_name(self, obj) -> str:
        return format_user_short_name(obj)

    def get_avatar_url(self, obj) -> str:
        return _build_absolute_media_url(self.context.get('request'), obj.avatar) or obj.external_avatar_url or ''


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'middle_name', 'birth_date', 'avatar']


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)
    new_password_confirm = serializers.CharField(write_only=True)

    def validate(self, attrs):
        request = self.context['request']
        if not request.user.check_password(attrs['current_password']):
            raise serializers.ValidationError({'current_password': 'Current password is incorrect.'})
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({'new_password_confirm': 'Passwords do not match.'})
        validate_password(attrs['new_password'], request.user)
        return attrs


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = [
            'username', 'first_name', 'last_name', 'middle_name', 'birth_date', 'email',
            'avatar', 'password', 'password_confirm'
        ]

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('This email is already registered.')
        return value

    def validate_username(self, value):
        value = value.strip()
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('This login is already registered.')
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({'password_confirm': 'Passwords do not match.'})
        validate_password(attrs['password'])
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        return User.objects.create_user(password=password, **validated_data)


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ResetPasswordConfirmSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.CharField(max_length=6)
    password = serializers.CharField(write_only=True)
    password_confirm = serializers.CharField(write_only=True)

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({'password_confirm': 'Passwords do not match.'})
        validate_password(attrs['password'])
        return attrs


class StaffUserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)
    display_name = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    updated_by_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'middle_name', 'birth_date',
            'avatar', 'avatar_url', 'external_avatar_url', 'auth_provider', 'external_id',
            'hemis_role', 'student_id_number', 'passport_pin', 'gender', 'faculty_name',
            'specialty_name', 'group_name', 'education_lang_name', 'education_form_name',
            'education_type_name', 'level_name', 'semester_name', 'student_status_name',
            'department_name', 'position_name', 'role', 'full_name', 'display_name', 'is_active',
            'date_joined', 'updated_at', 'created_by', 'created_by_name', 'updated_by', 'updated_by_name'
        ]
        read_only_fields = ['id', 'date_joined', 'updated_at', 'created_by', 'created_by_name', 'updated_by', 'updated_by_name']

    def get_display_name(self, obj) -> str:
        return format_user_short_name(obj)

    def get_avatar_url(self, obj) -> str:
        return _build_absolute_media_url(self.context.get('request'), obj.avatar) or obj.external_avatar_url or ''

    def get_created_by_name(self, obj) -> str:
        return _safe_user_label(obj.created_by)

    def get_updated_by_name(self, obj) -> str:
        return _safe_user_label(obj.updated_by)


class StaffUserCreateUpdateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, allow_blank=False)

    class Meta:
        model = User
        fields = [
            'username', 'email', 'first_name', 'last_name', 'middle_name', 'birth_date',
            'avatar', 'role', 'is_active', 'password'
        ]

    def validate_email(self, value):
        value = value.lower()
        qs = User.objects.filter(email__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return value

    def validate_username(self, value):
        value = value.strip()
        qs = User.objects.filter(username__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('A user with this login already exists.')
        return value

    def validate_role(self, value):
        request = self.context['request']
        requester = request.user
        if value not in STAFF_ROLES:
            raise serializers.ValidationError('Only staff roles can access the admin panel.')
        if requester.role == UserRole.SUPER_ADMIN and value in [UserRole.SUPER_ADMIN, UserRole.DEVELOPER]:
            raise serializers.ValidationError('Super admins can create or update only ADMIN and KUTUBXONACHI users.')
        if requester.role != UserRole.DEVELOPER and requester.role != UserRole.SUPER_ADMIN:
            raise serializers.ValidationError('Only SUPER_ADMIN and DEVELOPER can manage admin users.')
        return value

    def validate(self, attrs):
        request = self.context['request']
        requester = request.user
        target = self.instance
        target_role = attrs.get('role', getattr(target, 'role', None))

        if target and target.pk == requester.pk:
            raise serializers.ValidationError('You cannot edit your own account here.')

        if requester.role == UserRole.SUPER_ADMIN:
            if target and target.role in [UserRole.SUPER_ADMIN, UserRole.DEVELOPER]:
                raise serializers.ValidationError('Super admins cannot edit SUPER_ADMIN or DEVELOPER users.')
            if target_role in [UserRole.SUPER_ADMIN, UserRole.DEVELOPER]:
                raise serializers.ValidationError('Super admins can create or update only ADMIN and KUTUBXONACHI users.')

        if requester.role != UserRole.DEVELOPER and target and target.role == UserRole.DEVELOPER:
            raise serializers.ValidationError('Only developers can manage developer users.')

        return attrs

    def create(self, validated_data):
        password = validated_data.pop('password', None)
        if not password:
            raise serializers.ValidationError({'password': 'Password is required for a new staff user.'})
        validate_password(password)
        role = validated_data.pop('role', UserRole.ADMIN)
        request = self.context.get('request')
        return User.objects.create_user(
            password=password,
            role=role,
            is_staff=True,
            is_superuser=role == UserRole.DEVELOPER,
            created_by=request.user if request and request.user.is_authenticated else None,
            updated_by=request.user if request and request.user.is_authenticated else None,
            **validated_data,
        )

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        request = self.context.get('request')
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.is_staff = instance.role in STAFF_ROLES
        instance.is_superuser = instance.role == UserRole.DEVELOPER
        if request and request.user.is_authenticated:
            instance.updated_by = request.user
        if password:
            instance.set_password(password)
        instance.save()
        return instance
