from django.core.management import call_command
from rest_framework.test import APITestCase
from hms import models


class HmsPostgreSqlApiTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command('seed_hms')

    def _auth(self, username):
        res = self.client.post('/api/auth/login/', {'username': username, 'password': 'MedCare@2026'}, format='json')
        self.assertEqual(res.status_code, 200, res.content)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        return res.data['user']

    def test_health_and_seeded_bootstrap(self):
        h = self.client.get('/api/health/')
        self.assertEqual(h.status_code, 200)
        self.assertEqual(h.data['database'], 'postgresql')

        self._auth('super_admin')
        boot = self.client.get('/api/bootstrap/')
        self.assertEqual(boot.status_code, 200)
        self.assertEqual(len(boot.data['patients']), 15)
        self.assertEqual(len(boot.data['doctors']), 6)
        self.assertGreater(len(boot.data['beds']), 0)

    def test_role_permissions_enforced(self):
        # Patient cannot register another patient or view all patients
        self._auth('patient')
        res = self.client.post('/api/patients/', {'name': 'Hack'}, format='json')
        self.assertEqual(res.status_code, 403)

        boot = self.client.get('/api/bootstrap/')
        self.assertEqual(boot.status_code, 200)
        self.assertEqual(len(boot.data['patients']), 1)
        self.assertEqual(boot.data['patients'][0]['id'], 'HMS-2026-000101')

        # Lab technician cannot approve lab reports (doctors / super_admin only)
        self._auth('lab_technician')
        res = self.client.post('/api/lab/results/L5003/approve/')
        self.assertEqual(res.status_code, 403)

    def test_end_to_end_clinical_and_billing_persistence(self):
        self._auth('super_admin')

        # 1. Register patient
        p_res = self.client.post('/api/patients/', {
            'name': 'Test Patient',
            'gender': 'F',
            'age': 31,
            'phone': '9876543210',
            'allergies': ['Penicillin'],
        }, format='json')
        self.assertEqual(p_res.status_code, 201)
        pid = p_res.data['id']
        self.assertTrue(models.Patient.objects.filter(pk=pid).exists())

        # 2. Book appointment
        ap_res = self.client.post('/api/appointments/', {
            'patientId': pid,
            'doctorId': 'D001',
            'date': models.Appointment.objects.first().date,
            'slot': '12:45',
            'type': 'Walk-in',
        }, format='json')
        self.assertEqual(ap_res.status_code, 201)
        aid = ap_res.data['id']

        # 3. Save OPD consultation (creates visit, rx, lab order, invoice, completes appt)
        c_res = self.client.post('/api/opd/consultations/', {
            'appointmentId': aid,
            'patientId': pid,
            'doctorId': 'D001',
            'fee': 500,
            'vitals': {'bp': '120/80'},
            'diagnosis': 'R50.9 Fever, unspecified',
            'notes': 'Rest and fluids',
            'prescription': {
                'items': [{'medicineId': 'M01', 'name': 'Paracetamol 500 mg', 'dose': '1-0-1', 'days': 3, 'qty': 6}],
                'advice': 'Take after food',
            },
            'labTests': ['CBC'],
        }, format='json')
        self.assertEqual(c_res.status_code, 201)
        inv_id = c_res.data['invoice']['id']
        rx_id = c_res.data['prescription']['id']
        self.assertEqual(models.Appointment.objects.get(pk=aid).status, 'Completed')

        # 4. Pharmacy FEFO dispense decrements PostgreSQL batch qty
        before_qty = models.MedicineBatch.objects.get(medicine_id='M01', batch='PCM2507').qty
        sale_res = self.client.post('/api/pharmacy/sales/', {
            'prescription': rx_id,
            'patient': 'Test Patient',
            'lines': [{'medicineId': 'M01', 'batch': 'PCM2507', 'qty': 6}],
        }, format='json')
        self.assertEqual(sale_res.status_code, 201)
        after_qty = models.MedicineBatch.objects.get(medicine_id='M01', batch='PCM2507').qty
        self.assertEqual(after_qty, before_qty - 6)
        self.assertTrue(models.Prescription.objects.get(pk=rx_id).dispensed)

        # 5. Record payment on generated invoice
        pay_res = self.client.post('/api/billing/payments/', {
            'invoice': inv_id,
            'method': 'UPI',
            'amount': 500,
            'ref': 'UPI-TEST-1',
        }, format='json')
        self.assertEqual(pay_res.status_code, 201)
        self.assertEqual(len(models.Invoice.objects.get(pk=inv_id).payments), 1)
