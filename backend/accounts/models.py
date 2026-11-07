from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.db import models
from django.utils import timezone
from datetime import timedelta
import secrets


class UserRole(models.TextChoices):
    USER = 'USER', 'User'
    KUTUBXONACHI = 'KUTUBXONACHI', 'Kutubxonachi'
    ADMIN = 'ADMIN', 'Admin'
    SUPER_ADMIN = 'SUPER_ADMIN', 'Super Admin'
    DEVELOPER = 'DEVELOPER', 'Developer'


STAFF_ROLES = [UserRole.KUTUBXONACHI, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DEVELOPER]
CONTENT_ROLES = [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DEVELOPER]
BOOK_MANAGER_ROLES = [UserRole.KUTUBXONACHI, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DEVELOPER]


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create_user(self, email, password, username=None, **extra_fields):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        username = (username or extra_fields.pop('username', '') or email).strip()
        if not username:
            raise ValueError('Login is required')
        user = self.model(email=email, username=username, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, username=None, **extra_fields):
        role = extra_fields.get('role', UserRole.USER)
        extra_fields.setdefault('is_staff', role in STAFF_ROLES)
        extra_fields.setdefault('is_superuser', role == UserRole.DEVELOPER)
        extra_fields.setdefault('role', role)
        return self._create_user(email, password, username=username, **extra_fields)

    def create_superuser(self, email, password, username=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', UserRole.DEVELOPER)
        return self._create_user(email, password, username=username or email, **extra_fields)


class User(AbstractUser):
    username = models.CharField(
        max_length=150,
        unique=True,
        validators=[UnicodeUsernameValidator()],
    )
    email = models.EmailField(unique=True)
    middle_name = models.CharField(max_length=150, blank=True, default='')
    birth_date = models.DateField(null=True, blank=True)
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)
    external_avatar_url = models.CharField(max_length=1000, blank=True, default='')
    auth_provider = models.CharField(max_length=40, blank=True, default='')
    external_id = models.CharField(max_length=120, blank=True, default='')
    hemis_role = models.CharField(max_length=30, blank=True, default='')
    student_id_number = models.CharField(max_length=80, blank=True, default='')
    passport_pin = models.CharField(max_length=32, blank=True, default='')
    gender = models.CharField(max_length=80, blank=True, default='')
    faculty_name = models.CharField(max_length=255, blank=True, default='')
    specialty_name = models.CharField(max_length=255, blank=True, default='')
    group_name = models.CharField(max_length=255, blank=True, default='')
    education_lang_name = models.CharField(max_length=120, blank=True, default='')
    education_form_name = models.CharField(max_length=120, blank=True, default='')
    education_type_name = models.CharField(max_length=120, blank=True, default='')
    level_name = models.CharField(max_length=120, blank=True, default='')
    semester_name = models.CharField(max_length=120, blank=True, default='')
    student_status_name = models.CharField(max_length=120, blank=True, default='')
    department_name = models.CharField(max_length=255, blank=True, default='')
    position_name = models.CharField(max_length=255, blank=True, default='')
    university_code = models.CharField(max_length=20, blank=True, default='')
    university_name = models.CharField(max_length=255, blank=True, default='')
    role = models.CharField(max_length=20, choices=UserRole.choices, default=UserRole.USER)
    created_by = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='created_staff_users')
    updated_by = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='updated_staff_users')
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    objects = UserManager()

    def __str__(self):
        return self.username or self.email

    @property
    def full_name(self):
        values = [self.first_name, self.last_name, self.middle_name]
        return ' '.join([value for value in values if value]).strip()


class PasswordResetCode(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reset_codes')
    code = models.CharField(max_length=6)
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    @classmethod
    def generate_code(cls):
        return f"{secrets.randbelow(1_000_000):06d}"

    def is_expired(self):
        return timezone.now() > self.created_at + timedelta(minutes=15)

    def __str__(self):
        return f"{self.user.email} - {self.code}"


class University(models.Model):
    """A HEMIS higher-education institution (OTM).

    The rows are synced from the public hemis.uz universities directory by the
    `sync_universities` management command. Each institution runs its own HEMIS
    student cabinet under `student_link`; the student login flow authenticates
    against `https://<student_link>/rest`.
    """

    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=255)
    type_code = models.IntegerField(null=True, blank=True)
    employee_link = models.CharField(max_length=255, blank=True, default='')
    student_link = models.CharField(max_length=255, blank=True, default='')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['name']
        verbose_name = 'University'
        verbose_name_plural = 'Universities'

    def __str__(self):
        return f'{self.code} — {self.name}'

    @property
    def student_api_base(self):
        """Base URL of this OTM's HEMIS student REST API (no trailing slash)."""
        host = (self.student_link or '').strip().strip('/')
        if not host:
            return ''
        if not host.startswith(('http://', 'https://')):
            host = f'https://{host}'
        return f'{host.rstrip("/")}/rest'
