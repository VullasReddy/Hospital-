from rest_framework.permissions import BasePermission


class RolePermission(BasePermission):
    """Enforce per-view role restrictions defined on `allowed_roles`."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        roles = getattr(view, 'allowed_roles', None)
        if not roles:
            return True
        if callable(roles):
            roles = roles(request)
        return request.user.role in roles
