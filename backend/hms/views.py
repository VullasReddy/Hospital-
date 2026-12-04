import re
from datetime import date, datetime, timedelta
from django.contrib.auth import authenticate
from django.db import connection, transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from hms import models, serializers as S
from hms.permissions import RolePermission

ROLES_LABELS = {
    'super_admin': 'Super Admin',
    'hospital_admin': 'Hospital Admin',
    'doctor': 'Doctor',
    'nurse': 'Nurse',
    'receptionist': 'Receptionist',
    'lab_technician': 'Lab Technician',
    'pharmacist': 'Pharmacist',
    'accountant': 'Accountant',
    'hr_manager': 'HR Manager',
    'patient': 'Patient',
}

ADMIN = ('super_admin', 'hospital_admin')
STAFF = ('super_admin', 'hospital_admin', 'doctor', 'nurse', 'receptionist', 'lab_technician', 'pharmacist', 'accountant', 'hr_manager')


def _today():
    return date.today().isoformat()


def _now_time():
    return datetime.now().strftime('%H:%M')


def _timestamp():
    return f"{_today()} {_now_time()}"


def _client_ip(request):
    fwd = request.META.get('HTTP_X_FORWARDED_FOR', '')
    return fwd.split(',')[0].strip() or request.META.get('REMOTE_ADDR', '127.0.0.1')


def _audit(request, action, entity):
    u = request.user
    models.AuditLog.objects.create(
        at=_timestamp(),
        user=u.name or u.username,
        role=ROLES_LABELS.get(u.role, u.role),
        action=action,
        entity=entity,
        ip=_client_ip(request),
    )


def _notify(channel, to, text):
    models.Notification.objects.create(
        channel=channel,
        to=to,
        text=text,
        at=_timestamp(),
        status='Shown' if channel == 'System' else 'Queued (demo gateway)',
    )


def _next_id(model_cls, prefix, pad=0, default_start=1):
    best = default_start - 1
    for oid in model_cls.objects.filter(id__startswith=prefix).values_list('id', flat=True):
        m = re.search(r'(\d+)$', oid)
        if m:
            best = max(best, int(m.group(1)))
    num = best + 1
    return f"{prefix}{num:0{pad}d}" if pad else f"{prefix}{num}"


def _slots_for(doctor):
    out = []
    h, m = map(int, doctor.start.split(':'))
    eh, em = map(int, doctor.end.split(':'))
    while h * 60 + m < eh * 60 + em:
        out.append(f"{h:02d}:{m:02d}")
        m += doctor.slot
        h += m // 60
        m %= 60
    return out


@api_view(['GET'])
@permission_classes([AllowAny])
def health(request):
    with connection.cursor() as cur:
        cur.execute('SELECT 1')
        cur.fetchone()
    return Response({'status': 'ok', 'database': 'postgresql'})


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    ident = (request.data.get('username') or '').strip()
    password = request.data.get('password') or ''
    if not ident or not password:
        return Response({'detail': 'Username and password are required.'}, status=status.HTTP_400_BAD_REQUEST)

    username = ident
    if '@' in ident:
        match = models.User.objects.filter(email__iexact=ident).first()
        if match:
            username = match.username

    user = authenticate(request, username=username, password=password)
    if not user:
        return Response({'detail': 'Invalid username or password.'}, status=status.HTTP_401_UNAUTHORIZED)

    refresh = RefreshToken.for_user(user)
    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': S.ser_user(user),
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def bootstrap_view(request):
    u = request.user
    doctors = [S.ser_doctor(d) for d in models.Doctor.objects.all()]
    doctor_leaves = [S.ser_doctor_leave(l) for l in models.DoctorLeave.objects.all()]
    wards = [S.ser_ward(w) for w in models.Ward.objects.all()]
    rooms = [S.ser_room(r) for r in models.Room.objects.all()]
    lab_tests = [S.ser_lab_test(t) for t in models.LabTest.objects.all()]
    services = [S.ser_service(s) for s in models.ServiceItem.objects.all()]
    profile = S.ser_hospital_profile(models.HospitalProfile.objects.first())

    if u.role == 'patient':
        pid = u.patient_id
        patients = [S.ser_patient(p) for p in models.Patient.objects.filter(id=pid)]
        visits = [S.ser_visit(v) for v in models.Visit.objects.filter(patient_id=pid)]
        documents = [S.ser_document(d) for d in models.PatientDocument.objects.filter(patient_id=pid)]
        appointments = [S.ser_appointment(a) for a in models.Appointment.objects.filter(patient_id=pid)]
        admissions = [S.ser_admission(a) for a in models.Admission.objects.filter(patient_id=pid)]
        lab_orders = [S.ser_lab_order(o) for o in models.LabOrder.objects.filter(patient_id=pid)]
        prescriptions = [S.ser_prescription(r) for r in models.Prescription.objects.filter(patient_id=pid)]
        invoices = [S.ser_invoice(i) for i in models.Invoice.objects.filter(patient_id=pid)]
        return Response({
            'user': S.ser_user(u),
            'today': _today(),
            'hospitalProfile': profile,
            'doctors': doctors,
            'doctorLeaves': doctor_leaves,
            'wards': wards,
            'rooms': rooms,
            'labTests': lab_tests,
            'services': services,
            'patients': patients,
            'visits': visits,
            'documents': documents,
            'appointments': appointments,
            'admissions': admissions,
            'beds': [],
            'labOrders': lab_orders,
            'medicines': [],
            'suppliers': [],
            'purchaseOrders': [],
            'prescriptions': prescriptions,
            'invoices': invoices,
            'adjustments': [],
            'employees': [],
            'roster': [],
            'attendance': [],
            'leaveRequests': [],
            'notifications': [],
            'auditLogs': [],
            'sales': [],
            'stockAdjustments': [],
        })

    employees_qs = models.Employee.objects.all()
    roster = [
        {'employeeId': e.id, 'name': e.name, 'week': e.roster_week}
        for e in employees_qs if e.roster_week
    ]
    return Response({
        'user': S.ser_user(u),
        'today': _today(),
        'hospitalProfile': profile,
        'doctors': doctors,
        'doctorLeaves': doctor_leaves,
        'wards': wards,
        'rooms': rooms,
        'labTests': lab_tests,
        'services': services,
        'patients': [S.ser_patient(p) for p in models.Patient.objects.all()],
        'visits': [S.ser_visit(v) for v in models.Visit.objects.all()],
        'documents': [S.ser_document(d) for d in models.PatientDocument.objects.all()],
        'appointments': [S.ser_appointment(a) for a in models.Appointment.objects.all()],
        'admissions': [S.ser_admission(a) for a in models.Admission.objects.all()],
        'beds': [S.ser_bed(b) for b in models.Bed.objects.all()],
        'labOrders': [S.ser_lab_order(o) for o in models.LabOrder.objects.all()],
        'medicines': [S.ser_medicine(m) for m in models.Medicine.objects.prefetch_related('batches').all()],
        'suppliers': [S.ser_supplier(s) for s in models.Supplier.objects.all()],
        'purchaseOrders': [S.ser_po(p) for p in models.PurchaseOrder.objects.all()],
        'prescriptions': [S.ser_prescription(r) for r in models.Prescription.objects.all()],
        'invoices': [S.ser_invoice(i) for i in models.Invoice.objects.all()],
        'adjustments': [S.ser_billing_adj(a) for a in models.BillingAdjustment.objects.all()],
        'employees': [S.ser_employee(e) for e in employees_qs],
        'roster': roster,
        'attendance': [S.ser_attendance(a) for a in models.Attendance.objects.all()],
        'leaveRequests': [S.ser_leave(l) for l in models.LeaveRequest.objects.all()],
        'notifications': [S.ser_notification(n) for n in models.Notification.objects.all()],
        'auditLogs': [S.ser_audit(a) for a in models.AuditLog.objects.all()[:200]],
        'sales': [S.ser_sale(s) for s in models.PharmacySale.objects.all()],
        'stockAdjustments': [S.ser_stock_adj(a) for a in models.StockAdjustment.objects.all()],
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_summary(request):
    today = _today()
    total_beds = models.Bed.objects.count() or 1
    avail_beds = models.Bed.objects.filter(status='Available').count()
    occupied_beds = models.Bed.objects.filter(status='Occupied').count()
    return Response({
        'patients': models.Patient.objects.count(),
        'doctors': models.Doctor.objects.count(),
        'appointments': models.Appointment.objects.filter(date=today).exclude(status='Cancelled').count(),
        'admissions': models.Admission.objects.filter(status='Admitted').count(),
        'bedsAvailable': avail_beds,
        'bedsTotal': total_beds,
        'occupancy': round((occupied_beds / total_beds) * 100),
    })


class PatientListCreateView(APIView):
    permission_classes = [RolePermission]

    def allowed_roles(self, request):
        if request.method == 'GET':
            return STAFF
        return (*ADMIN, 'receptionist')

    def get(self, request):
        qs = models.Patient.objects.all()
        q = (request.query_params.get('q') or '').strip().lower()
        st = request.query_params.get('status') or ''
        gender = request.query_params.get('gender') or ''
        if st:
            qs = qs.filter(status=st)
        if gender:
            qs = qs.filter(gender=gender)
        rows = [S.ser_patient(p) for p in qs]
        if q:
            rows = [r for r in rows if q in f"{r['name']} {r['id']} {r['phone']}".lower()]
        return Response(rows)

    @transaction.atomic
    def post(self, request):
        d = request.data
        emergency = bool(d.get('emergency', False))
        pid = _next_id(models.Patient, f"HMS-{date.today().year}-", pad=6, default_start=101)
        age_val = d.get('age')
        age = int(age_val) if str(age_val).strip().isdigit() else None
        p = models.Patient.objects.create(
            id=pid,
            name=(d.get('name') or '').strip(),
            gender=d.get('gender') or '',
            age=age,
            blood=d.get('blood') or '',
            phone=d.get('phone') or '',
            address=d.get('address') or '',
            emergency_contact=d.get('emergencyContact') or '',
            aadhaar_last4=d.get('aadhaarLast4') or '',
            abha=d.get('abha') or '',
            insurance=d.get('insurance') or '',
            registered_on=_today(),
            status=d.get('status') or ('Emergency' if emergency else 'Active'),
            allergies=d.get('allergies') or [],
            chronic=d.get('chronic') or [],
            surgeries=d.get('surgeries') or [],
            medications=d.get('medications') or [],
            family=d.get('family') or '',
            emergency=emergency,
            condition=d.get('condition') or '',
        )
        _audit(request, 'CREATE', f"Patient {pid}{' (emergency)' if emergency else ''}")
        return Response(S.ser_patient(p), status=status.HTTP_201_CREATED)


class PatientDetailView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'receptionist', 'doctor')

    @transaction.atomic
    def patch(self, request, pk):
        p = get_object_or_404(models.Patient, pk=pk)
        d = request.data
        field_map = {
            'name': 'name', 'gender': 'gender', 'blood': 'blood', 'phone': 'phone',
            'address': 'address', 'emergencyContact': 'emergency_contact',
            'aadhaarLast4': 'aadhaar_last4', 'abha': 'abha', 'insurance': 'insurance',
            'status': 'status', 'allergies': 'allergies', 'chronic': 'chronic',
            'surgeries': 'surgeries', 'medications': 'medications', 'family': 'family',
            'condition': 'condition',
        }
        for k, attr in field_map.items():
            if k in d:
                setattr(p, attr, d[k])
        if 'age' in d:
            p.age = int(d['age']) if str(d['age']).strip().isdigit() else None
        p.emergency = False
        if p.status == 'Emergency':
            p.status = 'Active'
        p.save()
        _audit(request, 'UPDATE', f"Patient {p.id}")
        return Response(S.ser_patient(p))


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def patient_ehr(request, pk):
    if request.user.role == 'patient' and request.user.patient_id != pk:
        return Response({'detail': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
    p = get_object_or_404(models.Patient, pk=pk)
    return Response({
        'patient': S.ser_patient(p),
        'visits': [S.ser_visit(v) for v in p.visits.all()],
        'labOrders': [S.ser_lab_order(o) for o in p.lab_orders.all()],
        'prescriptions': [S.ser_prescription(r) for r in p.prescriptions.all()],
        'admissions': [S.ser_admission(a) for a in p.admissions.all()],
        'documents': [S.ser_document(d) for d in p.documents.all()],
    })


class PatientDocumentCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = STAFF

    @transaction.atomic
    def post(self, request, pk):
        p = get_object_or_404(models.Patient, pk=pk)
        name = (request.data.get('name') or '').strip()
        if not name:
            return Response({'detail': 'Document name is required.'}, status=status.HTTP_400_BAD_REQUEST)
        doc = models.PatientDocument.objects.create(patient=p, name=name, date=_today())
        _audit(request, 'CREATE', f"Document {name} for {p.id}")
        return Response(S.ser_document(doc), status=status.HTTP_201_CREATED)


class DoctorListCreateView(APIView):
    permission_classes = [RolePermission]

    def allowed_roles(self, request):
        return None if request.method == 'GET' else ADMIN

    def get(self, request):
        return Response([S.ser_doctor(d) for d in models.Doctor.objects.all()])

    @transaction.atomic
    def post(self, request):
        d = request.data
        did = _next_id(models.Doctor, 'D', pad=3, default_start=1)
        doc = models.Doctor.objects.create(
            id=did, name=d.get('name', ''), dept=d.get('dept', ''), qual=d.get('qual', ''),
            reg=d.get('reg', ''), exp=int(d.get('exp', 0)), fee=int(d.get('fee', 500)),
            phone=d.get('phone', ''), days=d.get('days', []), start=d.get('start', '09:00'),
            end=d.get('end', '13:00'), slot=int(d.get('slot', 15)), on_duty=bool(d.get('onDuty', True)),
        )
        _audit(request, 'CREATE', f"Doctor {did}")
        return Response(S.ser_doctor(doc), status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def doctor_availability(request, pk):
    doc = get_object_or_404(models.Doctor, pk=pk)
    dt = request.query_params.get('date') or _today()
    if models.DoctorLeave.objects.filter(doctor=doc, date=dt).exists():
        return Response([])
    day_code = datetime.strptime(dt, '%Y-%m-%d').strftime('%a')
    if day_code not in doc.days:
        return Response([])
    booked = set(
        models.Appointment.objects.filter(doctor=doc, date=dt)
        .exclude(status='Cancelled')
        .values_list('slot', flat=True)
    )
    return Response([{'time': t, 'free': t not in booked} for t in _slots_for(doc)])


class DoctorLeaveCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor')

    @transaction.atomic
    def post(self, request, pk):
        doc = get_object_or_404(models.Doctor, pk=pk)
        if request.user.role == 'doctor' and request.user.doctor_id != doc.id:
            return Response({'detail': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
        dt = request.data.get('date') or ''
        reason = request.data.get('reason') or ''
        if not dt:
            return Response({'detail': 'Date is required.'}, status=status.HTTP_400_BAD_REQUEST)
        lv = models.DoctorLeave.objects.create(doctor=doc, date=dt, reason=reason)
        _audit(request, 'CREATE', f"Doctor leave {doc.id} {dt}")
        return Response(S.ser_doctor_leave(lv), status=status.HTTP_201_CREATED)


class AppointmentListCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor', 'receptionist', 'patient')

    def get(self, request):
        qs = models.Appointment.objects.all()
        if request.user.role == 'patient':
            qs = qs.filter(patient_id=request.user.patient_id)
        return Response([S.ser_appointment(a) for a in qs])

    @transaction.atomic
    def post(self, request):
        d = request.data
        pid = request.user.patient_id if request.user.role == 'patient' else d.get('patientId')
        pat = get_object_or_404(models.Patient, pk=pid)
        doc = get_object_or_404(models.Doctor, pk=d.get('doctorId'))
        dt = d.get('date') or _today()
        slot = d.get('slot') or ''
        if models.Appointment.objects.filter(doctor=doc, date=dt, slot=slot).exclude(status='Cancelled').exists():
            return Response({'detail': 'Selected slot is already booked.'}, status=status.HTTP_409_CONFLICT)

        same_count = models.Appointment.objects.filter(doctor=doc, date=dt).count()
        token = f"{doc.id[-1]}{same_count + 1:02d}"
        aid = _next_id(models.Appointment, 'A', default_start=2001)
        ap_type = d.get('type') or 'Walk-in'
        ap = models.Appointment.objects.create(
            id=aid, patient=pat, patient_name=pat.name, doctor=doc, doctor_name=doc.name,
            dept=doc.dept, date=dt, slot=slot, token=token, type=ap_type, status='Booked',
            notify='Confirmation SMS/email queued (demo gateway)',
            history=[{'at': _timestamp(), 'event': f"Booked ({ap_type})"}],
        )
        _notify('SMS', pat.name, f"Appointment {dt} {slot} with {doc.name}, token {token}")
        _audit(request, 'CREATE', f"Appointment {aid}")
        return Response(S.ser_appointment(ap), status=status.HTTP_201_CREATED)


class AppointmentRescheduleView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor', 'receptionist', 'patient')

    @transaction.atomic
    def patch(self, request, pk):
        ap = get_object_or_404(models.Appointment, pk=pk)
        if request.user.role == 'patient' and ap.patient_id != request.user.patient_id:
            return Response({'detail': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
        dt = request.data.get('date') or ap.date
        slot = request.data.get('slot') or ap.slot
        reason = request.data.get('reason') or ''
        if models.Appointment.objects.filter(doctor=ap.doctor, date=dt, slot=slot).exclude(id=ap.id).exclude(status='Cancelled').exists():
            return Response({'detail': 'Selected slot is already booked.'}, status=status.HTTP_409_CONFLICT)
        ap.date = dt
        ap.slot = slot
        ap.status = 'Booked'
        ap.notify = 'Reschedule SMS queued (demo gateway)'
        ap.history = [*ap.history, {'at': _timestamp(), 'event': f"Rescheduled to {dt} {slot}: {reason}"}]
        ap.save()
        _audit(request, 'UPDATE', f"Appointment {ap.id} rescheduled")
        return Response(S.ser_appointment(ap))


class AppointmentCancelView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor', 'receptionist', 'patient')

    @transaction.atomic
    def post(self, request, pk):
        ap = get_object_or_404(models.Appointment, pk=pk)
        if request.user.role == 'patient' and ap.patient_id != request.user.patient_id:
            return Response({'detail': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
        reason = request.data.get('reason') or ''
        ap.status = 'Cancelled'
        ap.notify = 'Cancellation SMS queued (demo gateway)'
        ap.history = [*ap.history, {'at': _timestamp(), 'event': f"Cancelled: {reason}"}]
        ap.save()
        _audit(request, 'CANCEL', f"Appointment {ap.id}")
        return Response(S.ser_appointment(ap))


class AppointmentStatusView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor', 'receptionist', 'nurse')

    @transaction.atomic
    def patch(self, request, pk):
        ap = get_object_or_404(models.Appointment, pk=pk)
        st = request.data.get('status')
        if not st:
            return Response({'detail': 'Status required.'}, status=status.HTTP_400_BAD_REQUEST)
        ap.status = st
        ap.history = [*ap.history, {'at': _timestamp(), 'event': st}]
        ap.save()
        return Response(S.ser_appointment(ap))


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def doctor_queue(request, doctor_id):
    qs = (
        models.Appointment.objects.filter(doctor_id=doctor_id, date=_today())
        .exclude(status='Cancelled')
        .order_by('token')
    )
    return Response([S.ser_appointment(a) for a in qs])


class OpdVisitCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor', 'nurse', 'receptionist')

    @transaction.atomic
    def post(self, request):
        d = request.data
        pat = get_object_or_404(models.Patient, pk=d.get('patientId'))
        vid = _next_id(models.Visit, 'V', default_start=1001)
        visit = models.Visit.objects.create(
            id=vid, patient=pat, date=_today(), doctor=d.get('doctorName') or d.get('doctor') or '',
            type='OPD', diagnosis=d.get('diagnosis') or '', notes=d.get('notes') or '',
            vitals=d.get('vitals') or {},
        )
        _audit(request, 'CREATE', f"OPD visit {vid}")
        return Response(S.ser_visit(visit), status=status.HTTP_201_CREATED)


class OpdConsultationSaveView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor', 'nurse', 'receptionist')

    @transaction.atomic
    def post(self, request):
        d = request.data
        pat = get_object_or_404(models.Patient, pk=d.get('patientId'))
        doc = get_object_or_404(models.Doctor, pk=d.get('doctorId'))
        today = _today()

        vid = _next_id(models.Visit, 'V', default_start=1001)
        visit = models.Visit.objects.create(
            id=vid, patient=pat, date=today, doctor=doc.name, type='OPD',
            diagnosis=d.get('diagnosis') or '', notes=d.get('notes') or '', vitals=d.get('vitals') or {},
        )

        rx_data = d.get('prescription') or {}
        rx_items = rx_data.get('items') or []
        created_rx = None
        if rx_items:
            rxid = _next_id(models.Prescription, 'RX', default_start=9001)
            created_rx = models.Prescription.objects.create(
                id=rxid, patient=pat, patient_name=pat.name, doctor=doc.name, date=today,
                items=rx_items, advice=rx_data.get('advice') or '', dispensed=False,
            )

        created_labs = []
        for test_code in (d.get('labTests') or []):
            lid = _next_id(models.LabOrder, 'L', default_start=5001)
            created_labs.append(models.LabOrder.objects.create(
                id=lid, patient=pat, patient_name=pat.name, test=test_code,
                ordered_by=doc.name, source='OPD', date=today, status='Pending',
            ))

        inv_id = _next_id(models.Invoice, f"INV-{date.today().strftime('%y')}-", default_start=1001)
        invoice = models.Invoice.objects.create(
            id=inv_id, patient=pat, patient_name=pat.name, date=today, type='OPD', ref=vid,
            items=[{'desc': 'Consultation fee', 'qty': 1, 'rate': d.get('fee') or doc.fee, 'gst': 0}],
            deposit=0, payments=[], discount=0, insurance=None,
        )

        if d.get('appointmentId'):
            ap = models.Appointment.objects.filter(pk=d['appointmentId']).first()
            if ap:
                ap.status = 'Completed'
                ap.history = [*ap.history, {'at': _timestamp(), 'event': 'Completed'}]
                ap.save()

        follow_up_appt = None
        if d.get('followUp') and d.get('followUpSlot'):
            fu_date = d['followUp']
            fu_slot = d['followUpSlot']
            same_count = models.Appointment.objects.filter(doctor=doc, date=fu_date).count()
            token = f"{doc.id[-1]}{same_count + 1:02d}"
            aid = _next_id(models.Appointment, 'A', default_start=2001)
            follow_up_appt = models.Appointment.objects.create(
                id=aid, patient=pat, patient_name=pat.name, doctor=doc, doctor_name=doc.name,
                dept=doc.dept, date=fu_date, slot=fu_slot, token=token, type='Follow-up', status='Booked',
                notify='Confirmation SMS/email queued (demo gateway)',
                history=[{'at': _timestamp(), 'event': 'Booked (Follow-up)'}],
            )
            _notify('SMS', pat.name, f"Appointment {fu_date} {fu_slot} with {doc.name}, token {token}")

        _audit(request, 'CREATE', f"OPD visit {vid}")
        return Response({
            'visit': S.ser_visit(visit),
            'prescription': S.ser_prescription(created_rx) if created_rx else None,
            'labOrders': [S.ser_lab_order(o) for o in created_labs],
            'invoice': S.ser_invoice(invoice),
            'followUpAppointment': S.ser_appointment(follow_up_appt) if follow_up_appt else None,
        }, status=status.HTTP_201_CREATED)


class OpdPrescriptionCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor')

    @transaction.atomic
    def post(self, request, visit_id):
        v = get_object_or_404(models.Visit, pk=visit_id)
        items = request.data.get('items') or []
        if not items:
            return Response(None, status=status.HTTP_204_NO_CONTENT)
        rxid = _next_id(models.Prescription, 'RX', default_start=9001)
        rx = models.Prescription.objects.create(
            id=rxid, patient=v.patient, patient_name=v.patient.name, doctor=v.doctor,
            date=_today(), items=items, advice=request.data.get('advice') or '', dispensed=False,
        )
        return Response(S.ser_prescription(rx), status=status.HTTP_201_CREATED)


class IpdAdmissionCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor', 'receptionist')

    @transaction.atomic
    def post(self, request):
        d = request.data
        pat = get_object_or_404(models.Patient, pk=d.get('patientId'))
        bed = get_object_or_404(models.Bed, pk=d.get('bedId'))
        if pat.status == 'Admitted':
            return Response({'detail': 'Patient is already admitted.'}, status=status.HTTP_400_BAD_REQUEST)
        if bed.status != 'Available':
            return Response({'detail': 'Selected bed is not available.'}, status=status.HTTP_400_BAD_REQUEST)

        aid = _next_id(models.Admission, 'IP', default_start=3001)
        adm = models.Admission.objects.create(
            id=aid, patient=pat, patient_name=pat.name, bed=bed, doctor=d.get('doctor') or '',
            reason=d.get('reason') or '', admitted_on=_today(), advance=int(d.get('advance') or 0),
            attendant=d.get('attendant') or '', status='Admitted',
            diagnosis=d.get('diagnosis') or d.get('reason') or '',
            transfers=[{'at': _today(), 'from': '—', 'to': bed.label, 'by': request.user.name or request.user.username}],
            notes=[],
        )
        bed.status = 'Occupied'
        bed.patient = pat
        bed.save()
        pat.status = 'Admitted'
        pat.save()
        _audit(request, 'CREATE', f"Admission {aid}")
        return Response(S.ser_admission(adm), status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def ipd_beds(request):
    qs = models.Bed.objects.all()
    st = request.query_params.get('status')
    if st:
        qs = qs.filter(status=st)
    return Response([S.ser_bed(b) for b in qs])


class IpdBedStatusView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor', 'nurse', 'receptionist')

    @transaction.atomic
    def patch(self, request, pk):
        bed = get_object_or_404(models.Bed, pk=pk)
        st = request.data.get('status')
        if st not in ('Available', 'Occupied', 'Cleaning', 'Reserved'):
            return Response({'detail': 'Invalid bed status.'}, status=status.HTTP_400_BAD_REQUEST)
        bed.status = st
        if st != 'Occupied':
            bed.patient = None
        bed.save()
        return Response(S.ser_bed(bed))


class IpdTransferView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor', 'nurse', 'receptionist')

    @transaction.atomic
    def post(self, request, pk):
        adm = get_object_or_404(models.Admission, pk=pk)
        to_bed = get_object_or_404(models.Bed, pk=request.data.get('toBedId'))
        if to_bed.status != 'Available':
            return Response({'detail': 'Target bed is not available.'}, status=status.HTTP_400_BAD_REQUEST)
        from_bed = adm.bed
        from_bed.status = 'Cleaning'
        from_bed.patient = None
        from_bed.save()

        to_bed.status = 'Occupied'
        to_bed.patient = adm.patient
        to_bed.save()

        adm.bed = to_bed
        adm.transfers = [*adm.transfers, {'at': _today(), 'from': from_bed.label, 'to': to_bed.label, 'by': request.user.name or request.user.username}]
        adm.save()
        _audit(request, 'UPDATE', f"Transfer {adm.id} → {to_bed.label}")
        return Response(S.ser_admission(adm))


class IpdNoteCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor', 'nurse')

    @transaction.atomic
    def post(self, request, pk):
        adm = get_object_or_404(models.Admission, pk=pk)
        note = {
            'type': request.data.get('type') or 'Doctor round',
            'text': request.data.get('text') or '',
            'vitals': request.data.get('vitals') or '',
            'meds': request.data.get('meds') or '',
            'at': _timestamp(),
            'by': request.user.name or request.user.username,
        }
        adm.notes = [*adm.notes, note]
        adm.save()
        return Response(S.ser_admission(adm))


class IpdDischargeView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor')

    @transaction.atomic
    def post(self, request, pk):
        adm = get_object_or_404(models.Admission, pk=pk)
        adm.status = 'Discharged'
        adm.discharged_on = _today()
        adm.summary = request.data
        adm.save()
        bed = adm.bed
        bed.status = 'Cleaning'
        bed.patient = None
        bed.save()
        pat = adm.patient
        pat.status = 'Active'
        pat.save()
        _audit(request, 'UPDATE', f"Discharge {adm.id}")
        return Response(S.ser_admission(adm))


class LabOrderCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'doctor', 'lab_technician')

    @transaction.atomic
    def post(self, request):
        d = request.data
        pat = get_object_or_404(models.Patient, pk=d.get('patientId'))
        lid = _next_id(models.LabOrder, 'L', default_start=5001)
        order = models.LabOrder.objects.create(
            id=lid, patient=pat, patient_name=pat.name, test=d.get('test') or '',
            ordered_by=d.get('orderedBy') or '', source=d.get('source') or 'OPD',
            date=_today(), status='Pending',
        )
        _audit(request, 'CREATE', f"Lab order {lid}")
        return Response(S.ser_lab_order(order), status=status.HTTP_201_CREATED)


class LabOrderUpdateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'lab_technician')

    @transaction.atomic
    def patch(self, request, pk):
        o = get_object_or_404(models.LabOrder, pk=pk)
        d = request.data
        for k, attr in [('status', 'status'), ('barcode', 'barcode'), ('collectedAt', 'collected_at'), ('results', 'results'), ('approval', 'approval')]:
            if k in d:
                setattr(o, attr, d[k])
        o.save()
        _audit(request, 'UPDATE', f"Lab order {o.id}: {d.get('status') or 'results'}")
        return Response(S.ser_lab_order(o))


class LabApproveView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = ('doctor', 'super_admin')

    @transaction.atomic
    def post(self, request, pk):
        o = get_object_or_404(models.LabOrder, pk=pk)
        o.approval = 'Approved'
        o.approved_by = request.user.name or request.user.username
        o.save()
        _notify('SMS', o.patient_name, f"Your {o.test} report is ready")
        _audit(request, 'APPROVE', f"Lab report {o.id}")
        return Response(S.ser_lab_order(o))


class MedicineListCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'pharmacist', 'accountant', 'doctor')

    def get(self, request):
        return Response([S.ser_medicine(m) for m in models.Medicine.objects.prefetch_related('batches').all()])

    @transaction.atomic
    def post(self, request):
        if request.user.role not in (*ADMIN, 'pharmacist'):
            return Response({'detail': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
        d = request.data
        mid = _next_id(models.Medicine, 'M', pad=2, default_start=1)
        m = models.Medicine.objects.create(
            id=mid, name=d.get('name', ''), generic=d.get('generic', ''),
            category=d.get('category', 'Tablet'), hsn=d.get('hsn', ''),
            gst=int(d.get('gst', 12)), reorder=int(d.get('reorder', 100)),
        )
        _audit(request, 'CREATE', f"Medicine {mid} ({m.name})")
        return Response(S.ser_medicine(m), status=status.HTTP_201_CREATED)


class PharmacySaleCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'pharmacist')

    @transaction.atomic
    def post(self, request):
        d = request.data
        rx_id = d.get('prescription') or ''
        lines = d.get('lines') or []
        patient_name = d.get('patient') or ''
        for line in lines:
            batch = get_object_or_404(models.MedicineBatch, medicine_id=line['medicineId'], batch=line['batch'])
            if batch.qty < int(line['qty']):
                return Response({'detail': f"Insufficient stock in batch {batch.batch}."}, status=status.HTTP_400_BAD_REQUEST)
            batch.qty -= int(line['qty'])
            batch.save()
        if rx_id:
            rx = models.Prescription.objects.filter(pk=rx_id).first()
            if rx:
                rx.dispensed = True
                rx.save()
                if not patient_name:
                    patient_name = rx.patient_name
        sid = _next_id(models.PharmacySale, 'PH-', default_start=4001)
        sale = models.PharmacySale.objects.create(
            id=sid, patient=patient_name, prescription_id=rx_id, date=_today(), lines=lines,
        )
        _audit(request, 'CREATE', f"Pharmacy sale {sid}")
        return Response(S.ser_sale(sale), status=status.HTTP_201_CREATED)


class PurchaseOrderCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'pharmacist')

    @transaction.atomic
    def post(self, request):
        d = request.data
        sup = get_object_or_404(models.Supplier, pk=d.get('supplierId'))
        poid = _next_id(models.PurchaseOrder, 'PO-', default_start=7001)
        po = models.PurchaseOrder.objects.create(
            id=poid, supplier=sup, date=_today(), items=d.get('items') or [], status='Ordered',
        )
        _audit(request, 'CREATE', f"Purchase order {poid}")
        return Response(S.ser_po(po), status=status.HTTP_201_CREATED)


class PurchaseOrderReceiveView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'pharmacist')

    @transaction.atomic
    def post(self, request, pk):
        po = get_object_or_404(models.PurchaseOrder, pk=pk)
        if po.status == 'Received':
            return Response(S.ser_po(po))
        exp = f"{date.today().year + 2}-06-30"
        for i, it in enumerate(po.items):
            med = get_object_or_404(models.Medicine, pk=it['medicineId'])
            batch_code = f"GRN{po.id[-4:]}{i}"
            models.MedicineBatch.objects.create(
                medicine=med, batch=batch_code, expiry=exp,
                qty=int(it['qty']), mrp=round(float(it['rate']) * 1.35, 2),
            )
        po.status = 'Received'
        po.save()
        _audit(request, 'UPDATE', f"Goods receipt {po.id}")
        return Response(S.ser_po(po))


class StockAdjustmentCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'pharmacist')

    @transaction.atomic
    def post(self, request):
        d = request.data
        med = get_object_or_404(models.Medicine, pk=d.get('medicineId'))
        batch = get_object_or_404(models.MedicineBatch, medicine=med, batch=d.get('batch'))
        delta = int(d.get('delta') or 0)
        batch.qty = max(0, batch.qty + delta)
        batch.save()
        adj = models.StockAdjustment.objects.create(
            medicine=med, batch=batch.batch, delta=delta,
            reason=d.get('reason') or '', at=_today(), by=request.user.name or request.user.username,
        )
        _audit(request, 'UPDATE', f"Stock adjustment {batch.batch} ({delta})")
        return Response(S.ser_stock_adj(adj), status=status.HTTP_201_CREATED)


class InvoiceCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'accountant', 'receptionist')

    @transaction.atomic
    def post(self, request):
        d = request.data
        pat = get_object_or_404(models.Patient, pk=d.get('patientId'))
        inv_id = _next_id(models.Invoice, f"INV-{date.today().strftime('%y')}-", default_start=1001)
        inv = models.Invoice.objects.create(
            id=inv_id, patient=pat, patient_name=pat.name, date=_today(),
            type=d.get('type') or 'OPD', ref=d.get('ref') or 'Counter',
            items=d.get('items') or [], deposit=float(d.get('deposit') or 0),
            payments=[], discount=0, insurance=d.get('insurance'),
        )
        _audit(request, 'CREATE', f"Invoice {inv_id}")
        return Response(S.ser_invoice(inv), status=status.HTTP_201_CREATED)


class PaymentCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'accountant', 'receptionist')

    @transaction.atomic
    def post(self, request):
        d = request.data
        inv = get_object_or_404(models.Invoice, pk=d.get('invoice'))
        amount = float(d.get('amount') or 0)
        if amount <= 0:
            return Response({'detail': 'Amount must be positive.'}, status=status.HTTP_400_BAD_REQUEST)
        ref = d.get('ref') or f"RCPT-{int(datetime.now().timestamp()) % 100000}"
        payment = {'at': _today(), 'method': d.get('method') or 'Cash', 'amount': amount, 'ref': ref}
        inv.payments = [*inv.payments, payment]
        inv.save()
        _audit(request, 'CREATE', f"Payment on {inv.id}")
        return Response(S.ser_invoice(inv), status=status.HTTP_201_CREATED)


class BillingAdjustmentCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'accountant', 'receptionist')

    @transaction.atomic
    def post(self, request):
        d = request.data
        inv = get_object_or_404(models.Invoice, pk=d.get('invoiceId'))
        adj_id = _next_id(models.BillingAdjustment, 'ADJ-', pad=2, default_start=1)
        adj = models.BillingAdjustment.objects.create(
            id=adj_id, type=d.get('type') or 'Discount', invoice=inv,
            amount=float(d.get('amount') or 0), reason=d.get('reason') or '',
            requested_by=request.user.name or request.user.username, status='Pending approval',
        )
        _audit(request, 'CREATE', f"{adj.type} request {adj_id}")
        return Response(S.ser_billing_adj(adj), status=status.HTTP_201_CREATED)


class BillingAdjustmentDecideView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'accountant')

    @transaction.atomic
    def post(self, request, pk):
        adj = get_object_or_404(models.BillingAdjustment, pk=pk)
        st = request.data.get('status')
        if st not in ('Approved', 'Rejected'):
            return Response({'detail': 'Invalid decision.'}, status=status.HTTP_400_BAD_REQUEST)
        adj.status = st
        adj.decided_by = request.user.name or request.user.username
        adj.save()
        if st == 'Approved' and adj.type == 'Discount':
            inv = adj.invoice
            inv.discount = float(inv.discount) + float(adj.amount)
            inv.save()
        _audit(request, st.upper(), f"{adj.type} {adj.id}")
        return Response(S.ser_billing_adj(adj))


class ClaimStatusUpdateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'accountant')

    @transaction.atomic
    def patch(self, request, pk):
        inv = get_object_or_404(models.Invoice, pk=pk)
        if not inv.insurance:
            return Response({'detail': 'No insurance claim on invoice.'}, status=status.HTTP_400_BAD_REQUEST)
        inv.insurance = {**inv.insurance, 'status': request.data.get('status')}
        inv.save()
        _audit(request, 'UPDATE', f"Claim status {inv.id} → {inv.insurance['status']}")
        return Response(S.ser_invoice(inv))


class ServiceItemCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'accountant')

    @transaction.atomic
    def post(self, request):
        d = request.data
        code = (d.get('code') or '').strip().upper()
        if not code:
            return Response({'detail': 'Code is required.'}, status=status.HTTP_400_BAD_REQUEST)
        svc = models.ServiceItem.objects.create(
            code=code, name=d.get('name', ''), category=d.get('category', 'Procedure'),
            price=int(d.get('price', 0)), gst=int(d.get('gst', 0)),
        )
        _audit(request, 'CREATE', f"Service {code}")
        return Response(S.ser_service(svc), status=status.HTTP_201_CREATED)


class HrEmployeeListView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'hr_manager')

    def get(self, request):
        return Response([S.ser_employee(e) for e in models.Employee.objects.all()])


class HrLeaveCreateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'hr_manager')

    @transaction.atomic
    def post(self, request):
        d = request.data
        emp = get_object_or_404(models.Employee, pk=d.get('employeeId'))
        lvid = _next_id(models.LeaveRequest, 'LV-', default_start=1)
        lv = models.LeaveRequest.objects.create(
            id=lvid, employee=emp, name=emp.name, type=d.get('type') or 'Casual',
            from_date=d.get('from') or '', to_date=d.get('to') or '',
            reason=d.get('reason') or '', status='Pending',
        )
        _audit(request, 'CREATE', f"Leave {lvid}")
        return Response(S.ser_leave(lv), status=status.HTTP_201_CREATED)


class HrLeaveDecideView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'hr_manager')

    @transaction.atomic
    def post(self, request, pk):
        lv = get_object_or_404(models.LeaveRequest, pk=pk)
        st = request.data.get('status')
        if st not in ('Approved', 'Rejected'):
            return Response({'detail': 'Invalid status.'}, status=status.HTTP_400_BAD_REQUEST)
        lv.status = st
        lv.save()
        _audit(request, st.upper(), f"Leave {lv.id}")
        return Response(S.ser_leave(lv))


class HrAttendanceView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = (*ADMIN, 'hr_manager')

    @transaction.atomic
    def post(self, request):
        d = request.data
        emp = get_object_or_404(models.Employee, pk=d.get('employeeId'))
        st = d.get('status') or 'Present'
        today = _today()
        att, _ = models.Attendance.objects.get_or_create(
            employee=emp, date=today, defaults={'name': emp.name, 'status': st, 'in_time': ''},
        )
        att.status = st
        att.in_time = (att.in_time or _now_time()) if st == 'Present' else ''
        att.save()
        return Response(S.ser_attendance(att))


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def notifications_mark_all_read(request):
    models.Notification.objects.filter(read=False).update(read=True)
    return Response({'ok': True})


class HospitalProfileUpdateView(APIView):
    permission_classes = [RolePermission]
    allowed_roles = ADMIN

    @transaction.atomic
    def patch(self, request):
        prof = models.HospitalProfile.objects.first()
        if not prof:
            prof = models.HospitalProfile.objects.create(name='MedCare Hospital')
        d = request.data
        for k in ('name', 'address', 'phone', 'email', 'gstin', 'branches'):
            if k in d:
                setattr(prof, k, d[k])
        prof.save()
        _audit(request, 'UPDATE', 'Hospital profile')
        return Response(S.ser_hospital_profile(prof))
