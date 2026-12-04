from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    ROLE_CHOICES = [
        ('super_admin', 'Super Admin'),
        ('hospital_admin', 'Hospital Admin'),
        ('doctor', 'Doctor'),
        ('nurse', 'Nurse'),
        ('receptionist', 'Receptionist'),
        ('lab_technician', 'Lab Technician'),
        ('pharmacist', 'Pharmacist'),
        ('accountant', 'Accountant'),
        ('hr_manager', 'HR Manager'),
        ('patient', 'Patient'),
    ]
    name = models.CharField(max_length=150, blank=True)
    role = models.CharField(max_length=32, choices=ROLE_CHOICES, default='receptionist')
    doctor_id = models.CharField(max_length=32, blank=True, default='')
    patient_id = models.CharField(max_length=32, blank=True, default='')

    def __str__(self):
        return f"{self.username} ({self.role})"


class HospitalProfile(models.Model):
    name = models.CharField(max_length=200)
    address = models.CharField(max_length=300, blank=True, default='')
    phone = models.CharField(max_length=50, blank=True, default='')
    email = models.EmailField(blank=True, default='')
    gstin = models.CharField(max_length=50, blank=True, default='')
    branches = models.JSONField(default=list)


class Doctor(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    name = models.CharField(max_length=150)
    dept = models.CharField(max_length=100)
    qual = models.CharField(max_length=150, blank=True, default='')
    reg = models.CharField(max_length=80, blank=True, default='')
    exp = models.PositiveIntegerField(default=0)
    fee = models.PositiveIntegerField(default=500)
    phone = models.CharField(max_length=40, blank=True, default='')
    days = models.JSONField(default=list)
    start = models.CharField(max_length=10, default='09:00')
    end = models.CharField(max_length=10, default='13:00')
    slot = models.PositiveIntegerField(default=15)
    on_duty = models.BooleanField(default=True)

    class Meta:
        ordering = ['id']


class DoctorLeave(models.Model):
    doctor = models.ForeignKey(Doctor, on_delete=models.CASCADE, related_name='leaves')
    date = models.CharField(max_length=20)
    reason = models.CharField(max_length=255, blank=True, default='')

    class Meta:
        ordering = ['date']


class Patient(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    name = models.CharField(max_length=150)
    gender = models.CharField(max_length=10, blank=True, default='')
    age = models.PositiveIntegerField(null=True, blank=True)
    blood = models.CharField(max_length=10, blank=True, default='')
    phone = models.CharField(max_length=30, blank=True, default='')
    address = models.CharField(max_length=300, blank=True, default='')
    emergency_contact = models.CharField(max_length=150, blank=True, default='')
    aadhaar_last4 = models.CharField(max_length=4, blank=True, default='')
    abha = models.CharField(max_length=64, blank=True, default='')
    insurance = models.CharField(max_length=200, blank=True, default='')
    registered_on = models.CharField(max_length=20)
    status = models.CharField(max_length=32, default='Active')
    allergies = models.JSONField(default=list)
    chronic = models.JSONField(default=list)
    surgeries = models.JSONField(default=list)
    medications = models.JSONField(default=list)
    family = models.CharField(max_length=300, blank=True, default='')
    emergency = models.BooleanField(default=False)
    condition = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class PatientDocument(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='documents')
    name = models.CharField(max_length=255)
    date = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class Visit(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='visits')
    date = models.CharField(max_length=20)
    doctor = models.CharField(max_length=150)
    type = models.CharField(max_length=20, default='OPD')
    diagnosis = models.CharField(max_length=300, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    vitals = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class Appointment(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='appointments')
    patient_name = models.CharField(max_length=150)
    doctor = models.ForeignKey(Doctor, on_delete=models.CASCADE, related_name='appointments')
    doctor_name = models.CharField(max_length=150)
    dept = models.CharField(max_length=100)
    date = models.CharField(max_length=20)
    slot = models.CharField(max_length=10)
    token = models.CharField(max_length=20)
    type = models.CharField(max_length=32, default='Walk-in')
    status = models.CharField(max_length=32, default='Booked')
    notify = models.CharField(max_length=255, blank=True, default='')
    history = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['date', 'slot', 'id']


class Ward(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    name = models.CharField(max_length=100)
    type = models.CharField(max_length=50)
    charge = models.PositiveIntegerField(default=1500)

    class Meta:
        ordering = ['id']


class Room(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    type = models.CharField(max_length=50)
    tariff = models.PositiveIntegerField(default=1500)

    class Meta:
        ordering = ['id']


class Bed(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    ward = models.ForeignKey(Ward, on_delete=models.CASCADE, related_name='beds')
    ward_name = models.CharField(max_length=100)
    label = models.CharField(max_length=32)
    status = models.CharField(max_length=32, default='Available')
    patient = models.ForeignKey(Patient, null=True, blank=True, on_delete=models.SET_NULL, related_name='beds')

    class Meta:
        ordering = ['id']


class Admission(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='admissions')
    patient_name = models.CharField(max_length=150)
    bed = models.ForeignKey(Bed, on_delete=models.PROTECT, related_name='admissions')
    doctor = models.CharField(max_length=150)
    reason = models.TextField()
    admitted_on = models.CharField(max_length=20)
    discharged_on = models.CharField(max_length=20, blank=True, default='')
    advance = models.PositiveIntegerField(default=0)
    attendant = models.CharField(max_length=200, blank=True, default='')
    status = models.CharField(max_length=32, default='Admitted')
    diagnosis = models.CharField(max_length=300, blank=True, default='')
    transfers = models.JSONField(default=list)
    notes = models.JSONField(default=list)
    summary = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class LabTest(models.Model):
    code = models.CharField(max_length=32, primary_key=True)
    name = models.CharField(max_length=150)
    sample = models.CharField(max_length=100)
    price = models.PositiveIntegerField(default=0)
    params = models.JSONField(default=list)

    class Meta:
        ordering = ['code']


class LabOrder(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='lab_orders')
    patient_name = models.CharField(max_length=150)
    test = models.CharField(max_length=32)
    ordered_by = models.CharField(max_length=150)
    source = models.CharField(max_length=50, default='OPD')
    date = models.CharField(max_length=20)
    status = models.CharField(max_length=32, default='Pending')
    barcode = models.CharField(max_length=64, blank=True, default='')
    collected_at = models.CharField(max_length=50, blank=True, default='')
    results = models.JSONField(default=dict)
    approval = models.CharField(max_length=32, default='Pending')
    approved_by = models.CharField(max_length=150, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class Supplier(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    name = models.CharField(max_length=200)
    gstin = models.CharField(max_length=50, blank=True, default='')
    phone = models.CharField(max_length=40, blank=True, default='')
    outstanding = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    class Meta:
        ordering = ['id']


class Medicine(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    name = models.CharField(max_length=150)
    generic = models.CharField(max_length=150)
    category = models.CharField(max_length=50, default='Tablet')
    hsn = models.CharField(max_length=32, blank=True, default='')
    gst = models.PositiveIntegerField(default=12)
    reorder = models.PositiveIntegerField(default=100)

    class Meta:
        ordering = ['id']


class MedicineBatch(models.Model):
    medicine = models.ForeignKey(Medicine, on_delete=models.CASCADE, related_name='batches')
    batch = models.CharField(max_length=64)
    expiry = models.CharField(max_length=20)
    qty = models.IntegerField(default=0)
    mrp = models.FloatField(default=0)

    class Meta:
        unique_together = ('medicine', 'batch')
        ordering = ['expiry', 'batch']


class PurchaseOrder(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    supplier = models.ForeignKey(Supplier, on_delete=models.PROTECT, related_name='purchase_orders')
    date = models.CharField(max_length=20)
    items = models.JSONField(default=list)
    status = models.CharField(max_length=32, default='Ordered')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class StockAdjustment(models.Model):
    medicine = models.ForeignKey(Medicine, on_delete=models.CASCADE, related_name='adjustments')
    batch = models.CharField(max_length=64)
    delta = models.IntegerField()
    reason = models.CharField(max_length=200)
    at = models.CharField(max_length=20)
    by = models.CharField(max_length=150, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class Prescription(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='prescriptions')
    patient_name = models.CharField(max_length=150)
    doctor = models.CharField(max_length=150)
    date = models.CharField(max_length=20)
    items = models.JSONField(default=list)
    advice = models.TextField(blank=True, default='')
    dispensed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class PharmacySale(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    patient = models.CharField(max_length=150)
    prescription_id = models.CharField(max_length=32, blank=True, default='')
    date = models.CharField(max_length=20)
    lines = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class ServiceItem(models.Model):
    code = models.CharField(max_length=32, primary_key=True)
    name = models.CharField(max_length=150)
    category = models.CharField(max_length=50)
    price = models.PositiveIntegerField(default=0)
    gst = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['code']


class Invoice(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='invoices')
    patient_name = models.CharField(max_length=150)
    date = models.CharField(max_length=20)
    type = models.CharField(max_length=20, default='OPD')
    ref = models.CharField(max_length=64, blank=True, default='')
    items = models.JSONField(default=list)
    deposit = models.FloatField(default=0)
    payments = models.JSONField(default=list)
    discount = models.FloatField(default=0)
    insurance = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class BillingAdjustment(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    type = models.CharField(max_length=32)
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='adjustments')
    amount = models.FloatField()
    reason = models.CharField(max_length=255)
    requested_by = models.CharField(max_length=150, blank=True, default='')
    status = models.CharField(max_length=32, default='Pending approval')
    decided_by = models.CharField(max_length=150, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class Employee(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    name = models.CharField(max_length=150)
    designation = models.CharField(max_length=100)
    dept = models.CharField(max_length=100)
    joined = models.CharField(max_length=20)
    phone = models.CharField(max_length=40, blank=True, default='')
    qualification = models.CharField(max_length=100, blank=True, default='')
    basic = models.PositiveIntegerField(default=0)
    leave_balance = models.IntegerField(default=12)
    roster_week = models.JSONField(default=list)

    class Meta:
        ordering = ['id']


class Attendance(models.Model):
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='attendances')
    name = models.CharField(max_length=150)
    date = models.CharField(max_length=20)
    status = models.CharField(max_length=32, default='Present')
    in_time = models.CharField(max_length=20, blank=True, default='')

    class Meta:
        unique_together = ('employee', 'date')
        ordering = ['employee_id']


class LeaveRequest(models.Model):
    id = models.CharField(max_length=32, primary_key=True)
    employee = models.ForeignKey(Employee, on_delete=models.CASCADE, related_name='leave_requests')
    name = models.CharField(max_length=150)
    type = models.CharField(max_length=32)
    from_date = models.CharField(max_length=20)
    to_date = models.CharField(max_length=20)
    reason = models.CharField(max_length=255, blank=True, default='')
    status = models.CharField(max_length=32, default='Pending')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class Notification(models.Model):
    channel = models.CharField(max_length=32)
    to = models.CharField(max_length=150)
    text = models.TextField()
    at = models.CharField(max_length=40)
    status = models.CharField(max_length=80)
    read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']


class AuditLog(models.Model):
    at = models.CharField(max_length=40)
    user = models.CharField(max_length=150)
    role = models.CharField(max_length=80, blank=True, default='')
    action = models.CharField(max_length=32)
    entity = models.CharField(max_length=255)
    ip = models.CharField(max_length=64, blank=True, default='127.0.0.1')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']
