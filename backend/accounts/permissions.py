from rest_framework.permissions import BasePermission
from .models import BOOK_MANAGER_ROLES, CONTENT_ROLES, STAFF_ROLES, UserRole


class IsStaffRole(BasePermission):
    allowed_roles = []

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role in self.allowed_roles)


class IsBookManagerOrAbove(IsStaffRole):
    allowed_roles = BOOK_MANAGER_ROLES


class IsAdminOrAbove(IsStaffRole):
    allowed_roles = CONTENT_ROLES


class IsStaffUser(IsStaffRole):
    allowed_roles = STAFF_ROLES


class IsSuperAdminOrDeveloper(IsStaffRole):
    allowed_roles = [UserRole.SUPER_ADMIN, UserRole.DEVELOPER]


class IsDeveloper(IsStaffRole):
    allowed_roles = [UserRole.DEVELOPER]
