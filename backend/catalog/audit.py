from django.apps import apps


def log_admin_action(actor, action, instance=None, object_type='', object_id='', object_label='', details=None):
    try:
        AdminActivityLog = apps.get_model('catalog', 'AdminActivityLog')
        if instance is not None:
            object_type = object_type or instance.__class__.__name__
            object_id = str(getattr(instance, 'pk', '') or object_id or '')
            object_label = object_label or str(instance)
        AdminActivityLog.objects.create(
            actor=actor if getattr(actor, 'is_authenticated', False) else None,
            action=action,
            object_type=object_type or 'Object',
            object_id=object_id,
            object_label=(object_label or '')[:255],
            details=details or {},
        )
    except Exception:
        # Audit logging must never break the main admin action.
        return None
