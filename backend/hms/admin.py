from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from . import models


@admin.register(models.User)
class UserAdmin(BaseUserAdmin):
    list_display = ('username', 'name', 'role', 'doctor_id', 'patient_id', 'is_staff')
    fieldsets = BaseUserAdmin.fieldsets + (
        ('HMS Profile', {'fields': ('name', 'role', 'doctor_id', 'patient_id')}),
    )


for model in [
    models.HospitalProfile,
    models.Doctor,
    models.DoctorLeave,
    models.Patient,
    models.PatientDocument,
    models.Visit,
    models.Appointment,
    models.Ward,
    models.Room,
    models.Bed,
    models.Admission,
    models.LabTest,
    models.LabOrder,
    models.Supplier,
    models.Medicine,
    models.MedicineBatch,
    models.PurchaseOrder,
    models.StockAdjustment,
    models.Prescription,
    models.PharmacySale,
    models.ServiceItem,
    models.Invoice,
    models.BillingAdjustment,
    models.Employee,
    models.Attendance,
    models.LeaveRequest,
    models.Notification,
    models.AuditLog,
]:
    admin.site.register(model)
