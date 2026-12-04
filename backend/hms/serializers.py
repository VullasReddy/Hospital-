from hms import models


def ser_user(u):
    return {
        'id': u.id,
        'username': u.username,
        'name': u.name or u.username,
        'role': u.role,
        'doctorId': u.doctor_id or None,
        'patientId': u.patient_id or None,
    }


def ser_hospital_profile(p):
    if not p:
        return None
    return {
        'name': p.name,
        'address': p.address,
        'phone': p.phone,
        'email': p.email,
        'gstin': p.gstin,
        'branches': p.branches,
    }


def ser_doctor(d):
    return {
        'id': d.id,
        'name': d.name,
        'dept': d.dept,
        'qual': d.qual,
        'reg': d.reg,
        'exp': d.exp,
        'fee': d.fee,
        'phone': d.phone,
        'days': d.days,
        'start': d.start,
        'end': d.end,
        'slot': d.slot,
        'onDuty': d.on_duty,
    }


def ser_doctor_leave(l):
    return {'id': l.id, 'doctorId': l.doctor_id, 'date': l.date, 'reason': l.reason}


def ser_patient(p):
    return {
        'id': p.id,
        'name': p.name,
        'gender': p.gender,
        'age': '' if p.age is None else p.age,
        'blood': p.blood,
        'phone': p.phone,
        'address': p.address,
        'emergencyContact': p.emergency_contact,
        'aadhaarLast4': p.aadhaar_last4,
        'abha': p.abha,
        'insurance': p.insurance,
        'registeredOn': p.registered_on,
        'status': p.status,
        'allergies': p.allergies,
        'chronic': p.chronic,
        'surgeries': p.surgeries,
        'medications': p.medications,
        'family': p.family,
        'emergency': p.emergency,
        'condition': p.condition,
    }


def ser_document(d):
    return {'id': d.id, 'patientId': d.patient_id, 'name': d.name, 'date': d.date}


def ser_visit(v):
    return {
        'id': v.id,
        'patientId': v.patient_id,
        'date': v.date,
        'doctor': v.doctor,
        'type': v.type,
        'diagnosis': v.diagnosis,
        'notes': v.notes,
        'vitals': v.vitals,
    }


def ser_appointment(a):
    return {
        'id': a.id,
        'patientId': a.patient_id,
        'patientName': a.patient_name,
        'doctorId': a.doctor_id,
        'doctorName': a.doctor_name,
        'dept': a.dept,
        'date': a.date,
        'slot': a.slot,
        'token': a.token,
        'type': a.type,
        'status': a.status,
        'notify': a.notify,
        'history': a.history,
    }


def ser_ward(w):
    return {'id': w.id, 'name': w.name, 'type': w.type, 'charge': w.charge}


def ser_room(r):
    return {'id': r.id, 'type': r.type, 'tariff': r.tariff}


def ser_bed(b):
    return {
        'id': b.id,
        'wardId': b.ward_id,
        'ward': b.ward_name,
        'label': b.label,
        'status': b.status,
        'patientId': b.patient_id,
    }


def ser_admission(a):
    return {
        'id': a.id,
        'patientId': a.patient_id,
        'patientName': a.patient_name,
        'bedId': a.bed_id,
        'doctor': a.doctor,
        'reason': a.reason,
        'admittedOn': a.admitted_on,
        'dischargedOn': a.discharged_on,
        'advance': a.advance,
        'attendant': a.attendant,
        'status': a.status,
        'diagnosis': a.diagnosis,
        'transfers': a.transfers,
        'notes': a.notes,
        'summary': a.summary,
    }


def ser_lab_test(t):
    return {'code': t.code, 'name': t.name, 'sample': t.sample, 'price': t.price, 'params': t.params}


def ser_lab_order(o):
    return {
        'id': o.id,
        'patientId': o.patient_id,
        'patientName': o.patient_name,
        'test': o.test,
        'orderedBy': o.ordered_by,
        'source': o.source,
        'date': o.date,
        'status': o.status,
        'barcode': o.barcode,
        'collectedAt': o.collected_at,
        'results': o.results,
        'approval': o.approval,
        'approvedBy': o.approved_by,
    }


def ser_supplier(s):
    return {'id': s.id, 'name': s.name, 'gstin': s.gstin, 'phone': s.phone, 'outstanding': float(s.outstanding)}


def ser_medicine(m):
    return {
        'id': m.id,
        'name': m.name,
        'generic': m.generic,
        'category': m.category,
        'hsn': m.hsn,
        'gst': m.gst,
        'reorder': m.reorder,
        'batches': [
            {'batch': b.batch, 'expiry': b.expiry, 'qty': b.qty, 'mrp': b.mrp}
            for b in m.batches.all()
        ],
    }


def ser_po(p):
    return {'id': p.id, 'supplierId': p.supplier_id, 'date': p.date, 'items': p.items, 'status': p.status}


def ser_stock_adj(a):
    return {'id': a.id, 'medicineId': a.medicine_id, 'batch': a.batch, 'delta': a.delta, 'reason': a.reason, 'at': a.at, 'by': a.by}


def ser_prescription(r):
    return {
        'id': r.id,
        'patientId': r.patient_id,
        'patientName': r.patient_name,
        'doctor': r.doctor,
        'date': r.date,
        'items': r.items,
        'advice': r.advice,
        'dispensed': r.dispensed,
    }


def ser_sale(s):
    return {'id': s.id, 'patient': s.patient, 'prescriptionId': s.prescription_id, 'date': s.date, 'lines': s.lines}


def ser_service(s):
    return {'code': s.code, 'name': s.name, 'category': s.category, 'price': s.price, 'gst': s.gst}


def ser_invoice(i):
    return {
        'id': i.id,
        'patientId': i.patient_id,
        'patientName': i.patient_name,
        'date': i.date,
        'type': i.type,
        'ref': i.ref,
        'items': i.items,
        'deposit': i.deposit,
        'payments': i.payments,
        'discount': i.discount,
        'insurance': i.insurance,
    }


def ser_billing_adj(a):
    return {
        'id': a.id,
        'type': a.type,
        'invoiceId': a.invoice_id,
        'amount': a.amount,
        'reason': a.reason,
        'requestedBy': a.requested_by,
        'status': a.status,
        'decidedBy': a.decided_by,
    }


def ser_employee(e):
    return {
        'id': e.id,
        'name': e.name,
        'designation': e.designation,
        'dept': e.dept,
        'joined': e.joined,
        'phone': e.phone,
        'qualification': e.qualification,
        'basic': e.basic,
        'leaveBalance': e.leave_balance,
    }


def ser_attendance(a):
    return {'employeeId': a.employee_id, 'name': a.name, 'date': a.date, 'status': a.status, 'inTime': a.in_time}


def ser_leave(l):
    return {
        'id': l.id,
        'employeeId': l.employee_id,
        'name': l.name,
        'type': l.type,
        'from': l.from_date,
        'to': l.to_date,
        'reason': l.reason,
        'status': l.status,
    }


def ser_notification(n):
    return {'id': n.id, 'channel': n.channel, 'to': n.to, 'text': n.text, 'at': n.at, 'status': n.status, 'read': n.read}


def ser_audit(a):
    return {'at': a.at, 'user': a.user, 'role': a.role, 'action': a.action, 'entity': a.entity, 'ip': a.ip}
