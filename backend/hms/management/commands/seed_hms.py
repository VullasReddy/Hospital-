from datetime import date, timedelta
from django.core.management.base import BaseCommand
from django.db import transaction
from hms import models


def add_days(n):
    return (date.today() + timedelta(days=n)).isoformat()


def slots_for(d):
    out = []
    h, m = map(int, d['start'].split(':'))
    eh, em = map(int, d['end'].split(':'))
    while h * 60 + m < eh * 60 + em:
        out.append(f"{h:02d}:{m:02d}")
        m += d['slot']
        h += m // 60
        m %= 60
    return out


class Command(BaseCommand):
    help = 'Seed PostgreSQL database with initial MedCare HMS data'

    def add_arguments(self, parser):
        parser.add_argument('--reset', action='store_true', help='Clear existing HMS records before seeding')

    @transaction.atomic
    def handle(self, *args, **options):
        if options['reset']:
            for m in [
                models.AuditLog, models.Notification, models.LeaveRequest, models.Attendance,
                models.Employee, models.BillingAdjustment, models.Invoice, models.ServiceItem,
                models.PharmacySale, models.Prescription, models.StockAdjustment, models.PurchaseOrder,
                models.MedicineBatch, models.Medicine, models.Supplier, models.LabOrder, models.LabTest,
                models.Admission, models.Bed, models.Room, models.Ward, models.Appointment,
                models.Visit, models.PatientDocument, models.Patient, models.DoctorLeave,
                models.Doctor, models.HospitalProfile,
            ]:
                m.objects.all().delete()
            models.User.objects.all().delete()

        if models.Patient.objects.exists() and not options['reset']:
            self.stdout.write(self.style.NOTICE('HMS database already seeded. Use --reset to re-seed.'))
            return

        today = date.today().isoformat()

        demo_users = [
            ('super_admin', 'Rahul Sharma', 'super_admin', '', ''),
            ('hospital_admin', 'Anitha Rao', 'hospital_admin', '', ''),
            ('doctor', 'Dr. Priya Sharma', 'doctor', 'D001', ''),
            ('nurse', 'Lakshmi Devi', 'nurse', '', ''),
            ('receptionist', 'Kiran Kumar', 'receptionist', '', ''),
            ('lab_technician', 'Suresh Naidu', 'lab_technician', '', ''),
            ('pharmacist', 'Fathima Begum', 'pharmacist', '', ''),
            ('accountant', 'Venkat Reddy', 'accountant', '', ''),
            ('hr_manager', 'Divya Menon', 'hr_manager', '', ''),
            ('patient', 'Ravi Kumar', 'patient', '', 'HMS-2026-000101'),
        ]
        for uname, name, role, doc_id, pat_id in demo_users:
            u, created = models.User.objects.get_or_create(
                username=uname,
                defaults={
                    'name': name,
                    'role': role,
                    'doctor_id': doc_id,
                    'patient_id': pat_id,
                    'is_staff': role in ('super_admin', 'hospital_admin'),
                    'is_superuser': role == 'super_admin',
                },
            )
            if created:
                u.set_password('MedCare@2026')
                u.save()

        models.HospitalProfile.objects.create(
            name='MedCare Hospital',
            address='Narasaraopet, Andhra Pradesh, India',
            phone='0863 222 0000',
            email='info@medcare.example',
            gstin='37AAAAA0000A1Z0',
            branches=['Main campus'],
        )

        doctors_data = [
            dict(id='D001', name='Dr. Priya Sharma', dept='General Medicine', qual='MBBS, MD', reg='APMC-48211', exp=12, fee=500, phone='90000 11001', days=['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], start='09:00', end='13:00', slot=15, on_duty=True),
            dict(id='D002', name='Dr. Suresh Babu', dept='Cardiology', qual='MBBS, DM Cardiology', reg='APMC-39104', exp=18, fee=900, phone='90000 11002', days=['Mon', 'Wed', 'Fri'], start='10:00', end='14:00', slot=20, on_duty=True),
            dict(id='D003', name='Dr. Kavya Reddy', dept='Paediatrics', qual='MBBS, DCH', reg='TSMC-22019', exp=9, fee=600, phone='90000 11003', days=['Mon', 'Tue', 'Thu', 'Sat'], start='09:30', end='13:30', slot=15, on_duty=True),
            dict(id='D004', name='Dr. Rajesh Kumar', dept='Orthopaedics', qual='MBBS, MS Ortho', reg='APMC-51877', exp=15, fee=800, phone='90000 11004', days=['Tue', 'Thu', 'Sat'], start='11:00', end='15:00', slot=20, on_duty=False),
            dict(id='D005', name='Dr. Meena Iyer', dept='Gynaecology', qual='MBBS, MS OBG', reg='TNMC-77102', exp=14, fee=700, phone='90000 11005', days=['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], start='14:00', end='18:00', slot=15, on_duty=True),
            dict(id='D006', name='Dr. Arjun Varma', dept='Dermatology', qual='MBBS, MD DVL', reg='KMC-30155', exp=7, fee=600, phone='90000 11006', days=['Wed', 'Fri', 'Sat'], start='10:00', end='13:00', slot=15, on_duty=False),
        ]
        docs = {d['id']: models.Doctor.objects.create(**d) for d in doctors_data}
        models.DoctorLeave.objects.create(doctor=docs['D004'], date=today, reason='Conference')
        models.DoctorLeave.objects.create(doctor=docs['D001'], date=add_days(3), reason='Personal leave')

        p_names = [
            ('Ravi Kumar', 'M', 42, 'B+'), ('Sneha Reddy', 'F', 29, 'O+'), ('Arjun Vamsi', 'M', 35, 'A+'),
            ('Meena Patel', 'F', 56, 'AB+'), ('Mohammed Irfan', 'M', 63, 'O-'), ('Lakshmi Prasanna', 'F', 8, 'B+'),
            ('Venkatesh Rao', 'M', 71, 'A-'), ('Anjali Nair', 'F', 33, 'O+'), ('Sai Teja', 'M', 24, 'B-'),
            ('Harika Devi', 'F', 47, 'A+'), ('Naveen Chowdary', 'M', 52, 'O+'), ('Pooja Singh', 'F', 26, 'AB-'),
            ('Gopal Krishna', 'M', 68, 'B+'), ('Divya Sree', 'F', 4, 'O+'), ('Kiran Teja', 'M', 39, 'A+'),
        ]
        cities = ['Narasaraopet', 'Vijayawada', 'Hyderabad', 'Guntur', 'Bengaluru']
        patients = {}
        patient_list = []
        for i, (name, gender, age, blood) in enumerate(p_names):
            pid = f"HMS-2026-{101 + i:06d}"
            p = models.Patient.objects.create(
                id=pid, name=name, gender=gender, age=age, blood=blood,
                phone=f"98{str(48000000 + i * 1371)[:8]}",
                address=f"{10 + i}, Main Road, {cities[i % 5]}",
                emergency_contact=f"Family member · 97{str(10000000 + i * 911)[:8]}",
                aadhaar_last4=str(1000 + i * 37)[:4] if i % 3 == 0 else '',
                abha=f"91-{4000 + i}-{7000 + i}-{1200 + i}" if i % 4 == 0 else '',
                insurance=f"Star Health · Policy SH-{5520 + i}" if i % 3 == 1 else '',
                registered_on=add_days(-120 + i * 6),
                status='Admitted' if i in (4, 6) else 'Active',
                allergies=['Penicillin'] if i % 3 == 0 else (['Sulfa drugs'] if i % 4 == 1 else []),
                chronic=['Type 2 Diabetes'] if i % 2 == 0 else (['Hypertension'] if i % 5 == 1 else []),
                surgeries=['Appendectomy (2015)'] if i == 3 else [],
                family='Father: Hypertension' if i % 2 else 'No significant history',
                medications=['Metformin 500 mg BD'] if i % 2 == 0 else [],
                emergency=False,
            )
            patients[pid] = p
            patient_list.append(p)

        visits_data = [
            ('V1001', 'HMS-2026-000101', add_days(-40), 'Dr. Priya Sharma', 'OPD', 'E11.9 Type 2 diabetes mellitus', 'HbA1c 7.4. Continue Metformin.'),
            ('V1002', 'HMS-2026-000101', add_days(-12), 'Dr. Suresh Babu', 'OPD', 'R07.9 Chest pain, unspecified', 'ECG normal. Advised lipid profile.'),
            ('V1003', 'HMS-2026-000102', add_days(-5), 'Dr. Meena Iyer', 'OPD', 'Z34.0 Normal pregnancy supervision', 'Routine antenatal check.'),
            ('V1004', 'HMS-2026-000105', add_days(-3), 'Dr. Suresh Babu', 'IPD', 'I50.9 Heart failure', 'Admitted to ICU.'),
        ]
        for vid, pid, dt, doc_name, vtype, dx, notes in visits_data:
            models.Visit.objects.create(id=vid, patient=patients[pid], date=dt, doctor=doc_name, type=vtype, diagnosis=dx, notes=notes)

        models.PatientDocument.objects.create(patient=patients['HMS-2026-000101'], name='ECG report.pdf', date=add_days(-12))
        models.PatientDocument.objects.create(patient=patients['HMS-2026-000101'], name='Old prescription.jpg', date=add_days(-40))

        ap_status = ['Completed', 'Completed', 'In consultation', 'Waiting', 'Waiting', 'Booked', 'Booked', 'Cancelled']
        for i in range(16):
            d_dict = doctors_data[4 if i % 4 == 3 else i % 4]
            d_obj = docs[d_dict['id']]
            s = slots_for(d_dict)
            pat = patient_list[i % 15]
            slot_idx = (i // 4) + 1
            slot_val = s[slot_idx] if slot_idx < len(s) else s[0]
            st = ap_status[i % 8]
            models.Appointment.objects.create(
                id=f"A{2001 + i}",
                patient=pat,
                patient_name=pat.name,
                doctor=d_obj,
                doctor_name=d_obj.name,
                dept=d_obj.dept,
                date=today,
                slot=slot_val,
                token=f"{d_obj.id[-1]}{slot_idx:02d}",
                type='Walk-in' if i % 3 == 0 else 'Online',
                status=st,
                notify='Cancellation SMS queued' if i % 8 == 7 else 'Confirmation SMS queued',
                history=[{'at': today, 'event': 'Booked'}],
            )

        wards_data = [
            ('W1', 'General Ward A', 'General', 1500),
            ('W2', 'ICU', 'ICU', 8000),
            ('W3', 'Maternity', 'Maternity', 2500),
            ('W4', 'Paediatric', 'Paediatric', 2000),
        ]
        wards = {wid: models.Ward.objects.create(id=wid, name=wname, type=wtype, charge=chg) for wid, wname, wtype, chg in wards_data}

        for rid, rtype, tariff in [('R101', 'Private', 4500), ('R102', 'Private', 4500), ('R201', 'Semi-private', 2800), ('R202', 'Semi-private', 2800), ('GEN', 'General', 1500)]:
            models.Room.objects.create(id=rid, type=rtype, tariff=tariff)

        bed_statuses = ['Occupied', 'Available', 'Occupied', 'Cleaning', 'Available', 'Occupied', 'Reserved', 'Available']
        beds = {}
        for wi, (wid, wname, wtype, _) in enumerate(wards_data):
            count = 6 if wtype == 'ICU' else 8
            prefix = wname.split(' ')[0][:3].upper()
            for i in range(count):
                bid = f"{wid}-B{i + 1}"
                pat = None
                if bid == 'W2-B1':
                    pat = patients['HMS-2026-000105']
                elif bid == 'W1-B1':
                    pat = patients['HMS-2026-000107']
                beds[bid] = models.Bed.objects.create(
                    id=bid, ward=wards[wid], ward_name=wname, label=f"{prefix}-{i + 1}",
                    status=bed_statuses[(i + wi * 3) % 8], patient=pat,
                )

        models.Admission.objects.create(
            id='IP3001', patient=patients['HMS-2026-000105'], patient_name='Mohammed Irfan',
            bed=beds['W2-B1'], doctor='Dr. Suresh Babu', reason='Acute decompensated heart failure',
            admitted_on=add_days(-3), advance=30000, attendant='Son · 97000 22001', status='Admitted',
            diagnosis='I50.9 Heart failure',
            transfers=[{'at': add_days(-3), 'from': '—', 'to': 'ICU-1', 'by': 'Reception'}],
            notes=[
                {'at': add_days(-2), 'by': 'Dr. Suresh Babu', 'type': 'Doctor round', 'text': 'Breathlessness improving. Continue IV furosemide.', 'vitals': 'BP 138/86 · P 92 · SpO2 94%'},
                {'at': add_days(-1), 'by': 'Lakshmi Devi', 'type': 'Nurse note', 'text': 'Inj. Furosemide 40 mg given at 08:00.', 'vitals': 'BP 130/82 · P 88 · SpO2 96%'},
            ],
        )
        models.Admission.objects.create(
            id='IP3002', patient=patients['HMS-2026-000107'], patient_name='Venkatesh Rao',
            bed=beds['W1-B1'], doctor='Dr. Priya Sharma', reason='Community-acquired pneumonia',
            admitted_on=add_days(-1), advance=15000, attendant='Wife · 97000 22002', status='Admitted',
            diagnosis='J18.9 Pneumonia',
            transfers=[{'at': add_days(-1), 'from': '—', 'to': 'GEN-1', 'by': 'Reception'}],
            notes=[
                {'at': today, 'by': 'Dr. Priya Sharma', 'type': 'Doctor round', 'text': 'Afebrile since morning. Continue IV antibiotics.', 'vitals': 'T 99.1°F · P 86 · SpO2 95%'},
            ],
        )

        lab_tests = [
            ('CBC', 'Complete Blood Count', 'Blood (EDTA)', 350, [['Haemoglobin', 'g/dL', 12, 17], ['WBC', '×10³/µL', 4, 11], ['Platelets', '×10³/µL', 150, 450]]),
            ('FBS', 'Fasting Blood Sugar', 'Blood (Fluoride)', 120, [['Glucose (fasting)', 'mg/dL', 70, 100]]),
            ('LFT', 'Liver Function Test', 'Blood (Serum)', 650, [['SGOT', 'U/L', 5, 40], ['SGPT', 'U/L', 7, 56], ['Bilirubin total', 'mg/dL', 0.1, 1.2]]),
            ('LIPID', 'Lipid Profile', 'Blood (Serum)', 600, [['Total cholesterol', 'mg/dL', 0, 200], ['LDL', 'mg/dL', 0, 100], ['HDL', 'mg/dL', 40, 60]]),
            ('TSH', 'Thyroid Stimulating Hormone', 'Blood (Serum)', 400, [['TSH', 'µIU/mL', 0.4, 4.0]]),
            ('URINE', 'Urine Routine', 'Urine', 200, [['pH', '', 4.5, 8], ['Specific gravity', '', 1.005, 1.03]]),
        ]
        for code, name, sample, price, params in lab_tests:
            models.LabTest.objects.create(code=code, name=name, sample=sample, price=price, params=params)

        lab_orders = [
            ('L5001', 'HMS-2026-000101', 'Ravi Kumar', 'LIPID', 'Dr. Suresh Babu', 'OPD', add_days(-1), 'Completed', '260001LIP', f"{add_days(-1)} 09:10", {'Total cholesterol': 236, 'LDL': 152, 'HDL': 38}, 'Approved', 'Dr. Suresh Babu'),
            ('L5002', 'HMS-2026-000103', 'Arjun Vamsi', 'CBC', 'Dr. Priya Sharma', 'OPD', today, 'In process', '260002CBC', f"{today} 09:40", {}, 'Pending', ''),
            ('L5003', 'HMS-2026-000105', 'Mohammed Irfan', 'LFT', 'Dr. Suresh Babu', 'IPD', today, 'Completed', '260003LFT', f"{today} 07:30", {'SGOT': 62, 'SGPT': 71, 'Bilirubin total': 1.0}, 'Pending', ''),
            ('L5004', 'HMS-2026-000104', 'Meena Patel', 'FBS', 'Dr. Priya Sharma', 'Lab counter', today, 'Pending', '', '', {}, 'Pending', ''),
            ('L5005', 'HMS-2026-000110', 'Harika Devi', 'TSH', 'Dr. Meena Iyer', 'OPD', today, 'Collected', '260005TSH', f"{today} 10:05", {}, 'Pending', ''),
        ]
        for oid, pid, pname, test, ob, src, dt, st, bc, col, res, app, app_by in lab_orders:
            models.LabOrder.objects.create(
                id=oid, patient=patients[pid], patient_name=pname, test=test, ordered_by=ob,
                source=src, date=dt, status=st, barcode=bc, collected_at=col, results=res,
                approval=app, approved_by=app_by,
            )

        suppliers = {}
        for sid, sname, gstin, phone, out in [
            ('S01', 'Sri Balaji Pharma Distributors', '37ABCDE1234F1Z5', '0863 2223344', 48250),
            ('S02', 'Deccan Medical Agencies', '36PQRSX5678K1Z2', '040 27890011', 0),
            ('S03', 'Coastal Surgicals', '37LMNOP4321Q1Z9', '0866 2445566', 12600),
        ]:
            suppliers[sid] = models.Supplier.objects.create(id=sid, name=sname, gstin=gstin, phone=phone, outstanding=out)

        meds_data = [
            ('M01', 'Paracetamol 500 mg', 'Paracetamol', 'Tablet', '30049099', 12, 500, [('PCM2401', add_days(-10), 120, 2.0), ('PCM2507', add_days(400), 2400, 2.0)]),
            ('M02', 'Amoxicillin 500 mg', 'Amoxicillin', 'Capsule', '30041010', 12, 300, [('AMX2503', add_days(45), 180, 8.5)]),
            ('M03', 'Metformin 500 mg', 'Metformin', 'Tablet', '30049099', 12, 400, [('MET2502', add_days(80), 900, 3.2), ('MET2509', add_days(520), 1500, 3.2)]),
            ('M04', 'Atorvastatin 10 mg', 'Atorvastatin', 'Tablet', '30049099', 12, 200, [('ATV2504', add_days(300), 640, 6.0)]),
            ('M05', 'Pantoprazole 40 mg', 'Pantoprazole', 'Tablet', '30049099', 12, 300, [('PAN2505', add_days(20), 90, 7.5)]),
            ('M06', 'Ceftriaxone 1 g Inj.', 'Ceftriaxone', 'Injection', '30042019', 12, 100, [('CFT2506', add_days(200), 75, 62.0)]),
            ('M07', 'Furosemide 40 mg Inj.', 'Furosemide', 'Injection', '30049099', 12, 50, [('FUR2502', add_days(150), 140, 14.0)]),
            ('M08', 'Cetirizine 10 mg', 'Cetirizine', 'Tablet', '30049099', 12, 300, [('CET2508', add_days(610), 1100, 1.8)]),
        ]
        for mid, mname, gen, cat, hsn, gst, reo, batches in meds_data:
            m = models.Medicine.objects.create(id=mid, name=mname, generic=gen, category=cat, hsn=hsn, gst=gst, reorder=reo)
            for bcode, exp, qty, mrp in batches:
                models.MedicineBatch.objects.create(medicine=m, batch=bcode, expiry=exp, qty=qty, mrp=mrp)

        models.PurchaseOrder.objects.create(id='PO-7001', supplier=suppliers['S01'], date=add_days(-6), items=[{'medicineId': 'M02', 'qty': 500, 'rate': 6.1}], status='Ordered')
        models.PurchaseOrder.objects.create(id='PO-7000', supplier=suppliers['S02'], date=add_days(-15), items=[{'medicineId': 'M03', 'qty': 1500, 'rate': 2.3}], status='Received')

        models.StockAdjustment.objects.create(
            medicine_id='M01', batch='PCM2507', delta=-10, reason='Physical count correction', at=add_days(-2), by='Fathima Begum',
        )
        models.PharmacySale.objects.create(
            id='PH-4001', patient='Ravi Kumar', prescription_id='', date=add_days(-1),
            lines=[{'medicineId': 'M01', 'name': 'Paracetamol 500 mg', 'batch': 'PCM2507', 'expiry': add_days(400), 'qty': 10, 'mrp': 2.0, 'gst': 12}],
        )

        models.Prescription.objects.create(
            id='RX9001', patient=patients['HMS-2026-000101'], patient_name='Ravi Kumar', doctor='Dr. Suresh Babu', date=add_days(-1),
            items=[{'medicineId': 'M04', 'name': 'Atorvastatin 10 mg', 'dose': '0-0-1', 'days': 30, 'qty': 30}, {'medicineId': 'M03', 'name': 'Metformin 500 mg', 'dose': '1-0-1', 'days': 30, 'qty': 60}],
            advice='Low-fat diet, walk 30 min daily.', dispensed=False,
        )
        models.Prescription.objects.create(
            id='RX9002', patient=patients['HMS-2026-000103'], patient_name='Arjun Vamsi', doctor='Dr. Priya Sharma', date=today,
            items=[{'medicineId': 'M01', 'name': 'Paracetamol 500 mg', 'dose': '1-1-1', 'days': 3, 'qty': 9}, {'medicineId': 'M08', 'name': 'Cetirizine 10 mg', 'dose': '0-0-1', 'days': 5, 'qty': 5}],
            advice='Plenty of fluids.', dispensed=False,
        )

        for code, name, cat, price, gst in [
            ('CONS-GEN', 'Consultation – General', 'Consultation', 500, 0),
            ('CONS-SPL', 'Consultation – Specialist', 'Consultation', 900, 0),
            ('ECG', 'ECG', 'Procedure', 300, 0),
            ('XRAY', 'X-Ray Chest PA', 'Radiology', 450, 0),
            ('ICU-DAY', 'ICU bed charge (per day)', 'Room', 8000, 0),
            ('GEN-DAY', 'General ward (per day)', 'Room', 1500, 0),
            ('PKG-NORMAL', 'Normal delivery package', 'Package', 35000, 0),
            ('DRESS', 'Dressing', 'Procedure', 200, 0),
        ]:
            models.ServiceItem.objects.create(code=code, name=name, category=cat, price=price, gst=gst)

        invs = {}
        invs['INV-26-1001'] = models.Invoice.objects.create(
            id='INV-26-1001', patient=patients['HMS-2026-000105'], patient_name='Mohammed Irfan', date=today, type='IPD', ref='IP3001',
            items=[{'desc': 'ICU bed charge × 3 days', 'qty': 3, 'rate': 8000, 'gst': 0}, {'desc': 'Consultation – Specialist', 'qty': 3, 'rate': 900, 'gst': 0}, {'desc': 'Liver Function Test', 'qty': 1, 'rate': 650, 'gst': 0}, {'desc': 'Pharmacy – Furosemide 40 mg Inj. × 6', 'qty': 6, 'rate': 14, 'gst': 12}],
            deposit=30000, payments=[], discount=0, insurance={'tpa': 'Star Health TPA', 'status': 'Pre-auth approved', 'amount': 20000},
        )
        invs['INV-26-1002'] = models.Invoice.objects.create(
            id='INV-26-1002', patient=patients['HMS-2026-000101'], patient_name='Ravi Kumar', date=add_days(-1), type='OPD', ref='V1002',
            items=[{'desc': 'Consultation – Specialist', 'qty': 1, 'rate': 900, 'gst': 0}, {'desc': 'Lipid Profile', 'qty': 1, 'rate': 600, 'gst': 0}, {'desc': 'ECG', 'qty': 1, 'rate': 300, 'gst': 0}],
            deposit=0, payments=[{'at': add_days(-1), 'method': 'UPI', 'amount': 1000, 'ref': 'UPI-1002'}], discount=0, insurance=None,
        )
        invs['INV-26-1003'] = models.Invoice.objects.create(
            id='INV-26-1003', patient=patients['HMS-2026-000103'], patient_name='Arjun Vamsi', date=today, type='OPD', ref='V1005',
            items=[{'desc': 'Consultation – General', 'qty': 1, 'rate': 500, 'gst': 0}, {'desc': 'Complete Blood Count', 'qty': 1, 'rate': 350, 'gst': 0}],
            deposit=0, payments=[{'at': today, 'method': 'Cash', 'amount': 850, 'ref': 'RCPT-1003'}], discount=0, insurance=None,
        )

        models.BillingAdjustment.objects.create(id='ADJ-01', type='Discount', invoice=invs['INV-26-1002'], amount=100, reason='Senior citizen', requested_by='Kiran Kumar', status='Pending approval')
        models.BillingAdjustment.objects.create(id='ADJ-02', type='Refund', invoice=invs['INV-26-1003'], amount=350, reason='Test cancelled', requested_by='Venkat Reddy', status='Approved', decided_by='Venkat Reddy')

        emp_roles = [
            ('Lakshmi Devi', 'Staff Nurse', 'Nursing'), ('Kiran Kumar', 'Receptionist', 'Front Office'),
            ('Suresh Naidu', 'Lab Technician', 'Laboratory'), ('Fathima Begum', 'Pharmacist', 'Pharmacy'),
            ('Venkat Reddy', 'Accountant', 'Accounts'), ('Divya Menon', 'HR Manager', 'HR'),
            ('Ramesh Babu', 'Ward Boy', 'Nursing'), ('Swathi K', 'Staff Nurse', 'Nursing'),
            ('Priya Sharma', 'Consultant', 'General Medicine'), ('Suresh Babu', 'Consultant', 'Cardiology'),
        ]
        basics = [22000, 18000, 24000, 26000, 30000, 45000, 12000, 22000, 120000, 150000]
        shift_names = ['Morning', 'Evening', 'Night']
        emps = {}
        for i, (name, desig, dept) in enumerate(emp_roles):
            eid = f"E{101 + i}"
            qual = 'B.Sc Nursing' if 'Nurse' in desig else ('MBBS, MD' if desig == 'Consultant' else 'Graduate')
            roster_week = ['Off' if j == (i % 7) else shift_names[(i + j) % 3] for j in range(7)] if i < 8 else []
            emp = models.Employee.objects.create(
                id=eid, name=name, designation=desig, dept=dept, joined=add_days(-900 + i * 60),
                phone=f"91000 {20000 + i * 17}", qualification=qual, basic=basics[i],
                leave_balance=12 - (i % 5), roster_week=roster_week,
            )
            emps[eid] = emp
            att_status = 'Absent' if i == 6 else ('On leave' if i == 3 else 'Present')
            in_time = '' if i in (6, 3) else f"0{8 + (i % 2)}:{i * 5:02d}"
            models.Attendance.objects.create(employee=emp, name=name, date=today, status=att_status, in_time=in_time)

        models.LeaveRequest.objects.create(id='LV-1', employee=emps['E104'], name='Fathima Begum', type='Casual', from_date=today, to_date=today, reason='Family function', status='Approved')
        models.LeaveRequest.objects.create(id='LV-2', employee=emps['E108'], name='Swathi K', type='Sick', from_date=add_days(1), to_date=add_days(2), reason='Fever', status='Pending')
        models.LeaveRequest.objects.create(id='LV-3', employee=emps['E102'], name='Kiran Kumar', type='Earned', from_date=add_days(10), to_date=add_days(14), reason='Travel', status='Pending')

        models.Notification.objects.create(channel='SMS', to='Ravi Kumar', text='Appointment confirmed with Dr. Suresh Babu', at=f"{today} 08:12", status='Queued')
        models.Notification.objects.create(channel='Email', to='Ravi Kumar', text='Your Lipid Profile report is ready', at=f"{today} 08:40", status='Queued')
        models.Notification.objects.create(channel='System', to='Pharmacy', text='Paracetamol batch PCM2401 has expired', at=f"{today} 07:00", status='Shown')
        models.Notification.objects.create(channel='System', to='Lab', text='LFT for IP3001 awaiting doctor approval', at=f"{today} 09:15", status='Shown')

        models.AuditLog.objects.create(at=f"{today} 09:42", user='Kiran Kumar', role='Receptionist', action='CREATE', entity='Patient HMS-2026-000115', ip='10.0.0.21')
        models.AuditLog.objects.create(at=f"{today} 09:31", user='Dr. Priya Sharma', role='Doctor', action='CREATE', entity='Prescription RX9002', ip='10.0.0.34')
        models.AuditLog.objects.create(at=f"{today} 09:15", user='Suresh Naidu', role='Lab Technician', action='UPDATE', entity='Lab order L5003 results', ip='10.0.0.41')
        models.AuditLog.objects.create(at=f"{today} 08:55", user='Venkat Reddy', role='Accountant', action='APPROVE', entity='Refund ADJ-02', ip='10.0.0.18')
        models.AuditLog.objects.create(at=f"{today} 08:20", user='Anitha Rao', role='Hospital Admin', action='UPDATE', entity='Ward ICU charges', ip='10.0.0.10')

        self.stdout.write(self.style.SUCCESS('MedCare HMS PostgreSQL database seeded successfully!'))
