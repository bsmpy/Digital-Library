from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import PasswordResetCode, University, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    model = User
    list_display = ('email', 'first_name', 'last_name', 'hemis_role', 'student_id_number', 'group_name', 'role', 'is_active')
    ordering = ('email',)
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal info', {'fields': ('first_name', 'last_name', 'middle_name', 'birth_date', 'avatar', 'external_avatar_url')}),
        ('HEMIS profile', {'fields': ('auth_provider', 'external_id', 'hemis_role', 'student_id_number', 'passport_pin', 'gender', 'faculty_name', 'specialty_name', 'group_name', 'education_lang_name', 'education_form_name', 'education_type_name', 'level_name', 'semester_name', 'student_status_name', 'department_name', 'position_name', 'university_code', 'university_name')}),
        ('Permissions', {'fields': ('role', 'is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Important dates', {'fields': ('last_login', 'date_joined')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'password1', 'password2', 'role', 'is_staff', 'is_superuser'),
        }),
    )
    search_fields = ('email', 'first_name', 'last_name', 'student_id_number', 'group_name', 'faculty_name', 'specialty_name')


@admin.register(PasswordResetCode)
class PasswordResetCodeAdmin(admin.ModelAdmin):
    list_display = ('user', 'code', 'is_used', 'created_at')
    search_fields = ('user__email', 'code')


@admin.register(University)
class UniversityAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'type_code', 'student_link', 'employee_link', 'is_active')
    list_filter = ('is_active', 'type_code')
    search_fields = ('code', 'name', 'student_link', 'employee_link')
    ordering = ('name',)
