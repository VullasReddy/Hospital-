// DEMO / SAMPLE DATA — fictional records for demonstration only. Not real patient information.
const today = new Date()
export const iso = (d) => d.toISOString().slice(0, 10)
const addDays = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d) }
export const TODAY = iso(today)

export const ROLES = {
  super_admin: 'Super Admin', hospital_admin: 'Hospital Admin', doctor: 'Doctor', nurse: 'Nurse',
  receptionist: 'Receptionist', lab_technician: 'Lab Technician', pharmacist: 'Pharmacist',
  accountant: 'Accountant', hr_manager: 'HR Manager', patient: 'Patient',
}

export const demoUsers = {
  super_admin: { id: 1, name: 'Rahul Sharma', role: 'super_admin' },
  hospital_admin: { id: 2, name: 'Anitha Rao', role: 'hospital_admin' },
  doctor: { id: 3, name: 'Dr. Priya Sharma', role: 'doctor', doctorId: 'D001' },
  nurse: { id: 4, name: 'Lakshmi Devi', role: 'nurse' },
  receptionist: { id: 5, name: 'Kiran Kumar', role: 'receptionist' },
  lab_technician: { id: 6, name: 'Suresh Naidu', role: 'lab_technician' },
  pharmacist: { id: 7, name: 'Fathima Begum', role: 'pharmacist' },
  accountant: { id: 8, name: 'Venkat Reddy', role: 'accountant' },
  hr_manager: { id: 9, name: 'Divya Menon', role: 'hr_manager' },
  patient: { id: 10, name: 'Ravi Kumar', role: 'patient', patientId: 'HMS-2026-000101' },
}

export const departments = ['General Medicine', 'Cardiology', 'Orthopaedics', 'Paediatrics', 'Gynaecology', 'Dermatology', 'ENT', 'Surgery']

export const doctors = [
  { id: 'D001', name: 'Dr. Priya Sharma', dept: 'General Medicine', qual: 'MBBS, MD', reg: 'APMC-48211', exp: 12, fee: 500, phone: '90000 11001', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], start: '09:00', end: '13:00', slot: 15, onDuty: true },
  { id: 'D002', name: 'Dr. Suresh Babu', dept: 'Cardiology', qual: 'MBBS, DM Cardiology', reg: 'APMC-39104', exp: 18, fee: 900, phone: '90000 11002', days: ['Mon', 'Wed', 'Fri'], start: '10:00', end: '14:00', slot: 20, onDuty: true },
  { id: 'D003', name: 'Dr. Kavya Reddy', dept: 'Paediatrics', qual: 'MBBS, DCH', reg: 'TSMC-22019', exp: 9, fee: 600, phone: '90000 11003', days: ['Mon', 'Tue', 'Thu', 'Sat'], start: '09:30', end: '13:30', slot: 15, onDuty: true },
  { id: 'D004', name: 'Dr. Rajesh Kumar', dept: 'Orthopaedics', qual: 'MBBS, MS Ortho', reg: 'APMC-51877', exp: 15, fee: 800, phone: '90000 11004', days: ['Tue', 'Thu', 'Sat'], start: '11:00', end: '15:00', slot: 20, onDuty: false },
  { id: 'D005', name: 'Dr. Meena Iyer', dept: 'Gynaecology', qual: 'MBBS, MS OBG', reg: 'TNMC-77102', exp: 14, fee: 700, phone: '90000 11005', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], start: '14:00', end: '18:00', slot: 15, onDuty: true },
  { id: 'D006', name: 'Dr. Arjun Varma', dept: 'Dermatology', qual: 'MBBS, MD DVL', reg: 'KMC-30155', exp: 7, fee: 600, phone: '90000 11006', days: ['Wed', 'Fri', 'Sat'], start: '10:00', end: '13:00', slot: 15, onDuty: false },
]
export const doctorLeaves = [{ doctorId: 'D004', date: TODAY, reason: 'Conference' }, { doctorId: 'D001', date: addDays(3), reason: 'Personal leave' }]
export const doctorPerformance = doctors.map((d, i) => ({ doctorId: d.id, name: d.name, patients: 310 - i * 37, revenue: (310 - i * 37) * d.fee, avgMins: 12 + i, followUp: 41 - i * 3, rating: (4.8 - i * 0.1).toFixed(1) }))

const pNames = [['Ravi Kumar', 'M', 42, 'B+'], ['Sneha Reddy', 'F', 29, 'O+'], ['Arjun Vamsi', 'M', 35, 'A+'], ['Meena Patel', 'F', 56, 'AB+'], ['Mohammed Irfan', 'M', 63, 'O-'], ['Lakshmi Prasanna', 'F', 8, 'B+'], ['Venkatesh Rao', 'M', 71, 'A-'], ['Anjali Nair', 'F', 33, 'O+'], ['Sai Teja', 'M', 24, 'B-'], ['Harika Devi', 'F', 47, 'A+'], ['Naveen Chowdary', 'M', 52, 'O+'], ['Pooja Singh', 'F', 26, 'AB-'], ['Gopal Krishna', 'M', 68, 'B+'], ['Divya Sree', 'F', 4, 'O+'], ['Kiran Teja', 'M', 39, 'A+']]
const cities = ['Narasaraopet', 'Vijayawada', 'Hyderabad', 'Guntur', 'Bengaluru']
export const patients = pNames.map(([name, gender, age, blood], i) => ({
  id: `HMS-2026-${String(101 + i).padStart(6, '0')}`, name, gender, age, blood,
  phone: `98${String(48000000 + i * 1371).slice(0, 8)}`, address: `${10 + i}, Main Road, ${cities[i % 5]}`,
  emergencyContact: `Family member · 97${String(10000000 + i * 911).slice(0, 8)}`,
  aadhaarLast4: i % 3 === 0 ? String(1000 + i * 37).slice(0, 4) : '', abha: i % 4 === 0 ? `91-${4000 + i}-${7000 + i}-${1200 + i}` : '',
  insurance: i % 3 === 1 ? 'Star Health · Policy SH-' + (5520 + i) : '', registeredOn: addDays(-120 + i * 6), status: i === 4 || i === 6 ? 'Admitted' : 'Active',
  allergies: i % 3 === 0 ? ['Penicillin'] : i % 4 === 1 ? ['Sulfa drugs'] : [], chronic: i % 2 === 0 ? ['Type 2 Diabetes'] : i % 5 === 1 ? ['Hypertension'] : [],
  surgeries: i === 3 ? ['Appendectomy (2015)'] : [], family: i % 2 ? 'Father: Hypertension' : 'No significant history', medications: i % 2 === 0 ? ['Metformin 500 mg BD'] : [],
  emergency: false,
}))

export const visits = [
  { id: 'V1001', patientId: 'HMS-2026-000101', date: addDays(-40), doctor: 'Dr. Priya Sharma', type: 'OPD', diagnosis: 'E11.9 Type 2 diabetes mellitus', notes: 'HbA1c 7.4. Continue Metformin.' },
  { id: 'V1002', patientId: 'HMS-2026-000101', date: addDays(-12), doctor: 'Dr. Suresh Babu', type: 'OPD', diagnosis: 'R07.9 Chest pain, unspecified', notes: 'ECG normal. Advised lipid profile.' },
  { id: 'V1003', patientId: 'HMS-2026-000102', date: addDays(-5), doctor: 'Dr. Meena Iyer', type: 'OPD', diagnosis: 'Z34.0 Normal pregnancy supervision', notes: 'Routine antenatal check.' },
  { id: 'V1004', patientId: 'HMS-2026-000105', date: addDays(-3), doctor: 'Dr. Suresh Babu', type: 'IPD', diagnosis: 'I50.9 Heart failure', notes: 'Admitted to ICU.' },
]
export const documents = [{ patientId: 'HMS-2026-000101', name: 'ECG report.pdf', date: addDays(-12) }, { patientId: 'HMS-2026-000101', name: 'Old prescription.jpg', date: addDays(-40) }]

const slotsFor = (d) => { const out = []; let [h, m] = d.start.split(':').map(Number); const [eh, em] = d.end.split(':').map(Number); while (h * 60 + m < eh * 60 + em) { out.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`); m += d.slot; h += Math.floor(m / 60); m %= 60 } return out }
export { slotsFor }

const apStatus = ['Completed', 'Completed', 'In consultation', 'Waiting', 'Waiting', 'Booked', 'Booked', 'Cancelled']
export const appointments = Array.from({ length: 16 }, (_, i) => {
  const d = doctors[i % 4 === 3 ? 4 : i % 4]; const s = slotsFor(d)
  return { id: `A${2001 + i}`, patientId: patients[i % 15].id, patientName: patients[i % 15].name, doctorId: d.id, doctorName: d.name, dept: d.dept, date: TODAY, slot: s[Math.floor(i / 4) + 1] || s[0], token: `${d.id.slice(-1)}${String(Math.floor(i / 4) + 1).padStart(2, '0')}`, type: i % 3 === 0 ? 'Walk-in' : 'Online', status: apStatus[i % 8], notify: i % 8 === 7 ? 'Cancellation SMS queued (demo)' : 'Confirmation SMS queued (demo)', history: [{ at: TODAY, event: 'Booked' }] }
})

export const icd10 = [['E11.9', 'Type 2 diabetes mellitus without complications'], ['I10', 'Essential (primary) hypertension'], ['J06.9', 'Acute upper respiratory infection'], ['A09', 'Infectious gastroenteritis and colitis'], ['R50.9', 'Fever, unspecified'], ['M54.5', 'Low back pain'], ['K21.9', 'Gastro-oesophageal reflux disease'], ['J45.9', 'Asthma, unspecified'], ['N39.0', 'Urinary tract infection'], ['R07.9', 'Chest pain, unspecified']]

export const wards = [
  { id: 'W1', name: 'General Ward A', type: 'General', charge: 1500 }, { id: 'W2', name: 'ICU', type: 'ICU', charge: 8000 },
  { id: 'W3', name: 'Maternity', type: 'Maternity', charge: 2500 }, { id: 'W4', name: 'Paediatric', type: 'Paediatric', charge: 2000 },
]
export const rooms = [{ id: 'R101', type: 'Private', tariff: 4500 }, { id: 'R102', type: 'Private', tariff: 4500 }, { id: 'R201', type: 'Semi-private', tariff: 2800 }, { id: 'R202', type: 'Semi-private', tariff: 2800 }, { id: 'GEN', type: 'General', tariff: 1500 }]
const bedStatuses = ['Occupied', 'Available', 'Occupied', 'Cleaning', 'Available', 'Occupied', 'Reserved', 'Available']
export const beds = wards.flatMap((w, wi) => Array.from({ length: w.type === 'ICU' ? 6 : 8 }, (_, i) => ({ id: `${w.id}-B${i + 1}`, wardId: w.id, ward: w.name, label: `${w.name.split(' ')[0].slice(0, 3).toUpperCase()}-${i + 1}`, status: bedStatuses[(i + wi * 3) % 8], patientId: null })))
export const admissions = [
  { id: 'IP3001', patientId: 'HMS-2026-000105', patientName: 'Mohammed Irfan', bedId: 'W2-B1', doctor: 'Dr. Suresh Babu', reason: 'Acute decompensated heart failure', admittedOn: addDays(-3), advance: 30000, attendant: 'Son · 97000 22001', status: 'Admitted', diagnosis: 'I50.9 Heart failure', transfers: [{ at: addDays(-3), from: '—', to: 'ICU-1', by: 'Reception' }], notes: [{ at: addDays(-2), by: 'Dr. Suresh Babu', type: 'Doctor round', text: 'Breathlessness improving. Continue IV furosemide.', vitals: 'BP 138/86 · P 92 · SpO2 94%' }, { at: addDays(-1), by: 'Lakshmi Devi', type: 'Nurse note', text: 'Inj. Furosemide 40 mg given at 08:00.', vitals: 'BP 130/82 · P 88 · SpO2 96%' }] },
  { id: 'IP3002', patientId: 'HMS-2026-000107', patientName: 'Venkatesh Rao', bedId: 'W1-B1', doctor: 'Dr. Priya Sharma', reason: 'Community-acquired pneumonia', admittedOn: addDays(-1), advance: 15000, attendant: 'Wife · 97000 22002', status: 'Admitted', diagnosis: 'J18.9 Pneumonia', transfers: [{ at: addDays(-1), from: '—', to: 'GEN-1', by: 'Reception' }], notes: [{ at: TODAY, by: 'Dr. Priya Sharma', type: 'Doctor round', text: 'Afebrile since morning. Continue IV antibiotics.', vitals: 'T 99.1°F · P 86 · SpO2 95%' }] },
]
beds.find((b) => b.id === 'W2-B1').patientId = 'HMS-2026-000105'
beds.find((b) => b.id === 'W1-B1').patientId = 'HMS-2026-000107'

export const labTests = [
  { code: 'CBC', name: 'Complete Blood Count', sample: 'Blood (EDTA)', price: 350, params: [['Haemoglobin', 'g/dL', 12, 17], ['WBC', '×10³/µL', 4, 11], ['Platelets', '×10³/µL', 150, 450]] },
  { code: 'FBS', name: 'Fasting Blood Sugar', sample: 'Blood (Fluoride)', price: 120, params: [['Glucose (fasting)', 'mg/dL', 70, 100]] },
  { code: 'LFT', name: 'Liver Function Test', sample: 'Blood (Serum)', price: 650, params: [['SGOT', 'U/L', 5, 40], ['SGPT', 'U/L', 7, 56], ['Bilirubin total', 'mg/dL', 0.1, 1.2]] },
  { code: 'LIPID', name: 'Lipid Profile', sample: 'Blood (Serum)', price: 600, params: [['Total cholesterol', 'mg/dL', 0, 200], ['LDL', 'mg/dL', 0, 100], ['HDL', 'mg/dL', 40, 60]] },
  { code: 'TSH', name: 'Thyroid Stimulating Hormone', sample: 'Blood (Serum)', price: 400, params: [['TSH', 'µIU/mL', 0.4, 4.0]] },
  { code: 'URINE', name: 'Urine Routine', sample: 'Urine', price: 200, params: [['pH', '', 4.5, 8], ['Specific gravity', '', 1.005, 1.03]] },
]
export const labOrders = [
  { id: 'L5001', patientId: 'HMS-2026-000101', patientName: 'Ravi Kumar', test: 'LIPID', orderedBy: 'Dr. Suresh Babu', source: 'OPD', date: addDays(-1), status: 'Completed', barcode: '260001LIP', collectedAt: addDays(-1) + ' 09:10', results: { 'Total cholesterol': 236, LDL: 152, HDL: 38 }, approval: 'Approved', approvedBy: 'Dr. Suresh Babu' },
  { id: 'L5002', patientId: 'HMS-2026-000103', patientName: 'Arjun Vamsi', test: 'CBC', orderedBy: 'Dr. Priya Sharma', source: 'OPD', date: TODAY, status: 'In process', barcode: '260002CBC', collectedAt: TODAY + ' 09:40', results: {}, approval: 'Pending' },
  { id: 'L5003', patientId: 'HMS-2026-000105', patientName: 'Mohammed Irfan', test: 'LFT', orderedBy: 'Dr. Suresh Babu', source: 'IPD', date: TODAY, status: 'Completed', barcode: '260003LFT', collectedAt: TODAY + ' 07:30', results: { SGOT: 62, SGPT: 71, 'Bilirubin total': 1.0 }, approval: 'Pending' },
  { id: 'L5004', patientId: 'HMS-2026-000104', patientName: 'Meena Patel', test: 'FBS', orderedBy: 'Dr. Priya Sharma', source: 'Lab counter', date: TODAY, status: 'Pending', barcode: '', results: {}, approval: 'Pending' },
  { id: 'L5005', patientId: 'HMS-2026-000110', patientName: 'Harika Devi', test: 'TSH', orderedBy: 'Dr. Meena Iyer', source: 'OPD', date: TODAY, status: 'Collected', barcode: '260005TSH', collectedAt: TODAY + ' 10:05', results: {}, approval: 'Pending' },
]

export const suppliers = [
  { id: 'S01', name: 'Sri Balaji Pharma Distributors', gstin: '37ABCDE1234F1Z5', phone: '0863 2223344', outstanding: 48250 },
  { id: 'S02', name: 'Deccan Medical Agencies', gstin: '36PQRSX5678K1Z2', phone: '040 27890011', outstanding: 0 },
  { id: 'S03', name: 'Coastal Surgicals', gstin: '37LMNOP4321Q1Z9', phone: '0866 2445566', outstanding: 12600 },
]
export const medicines = [
  { id: 'M01', name: 'Paracetamol 500 mg', generic: 'Paracetamol', category: 'Tablet', hsn: '30049099', gst: 12, reorder: 500, batches: [{ batch: 'PCM2401', expiry: addDays(-10), qty: 120, mrp: 2.0 }, { batch: 'PCM2507', expiry: addDays(400), qty: 2400, mrp: 2.0 }] },
  { id: 'M02', name: 'Amoxicillin 500 mg', generic: 'Amoxicillin', category: 'Capsule', hsn: '30041010', gst: 12, reorder: 300, batches: [{ batch: 'AMX2503', expiry: addDays(45), qty: 180, mrp: 8.5 }] },
  { id: 'M03', name: 'Metformin 500 mg', generic: 'Metformin', category: 'Tablet', hsn: '30049099', gst: 12, reorder: 400, batches: [{ batch: 'MET2502', expiry: addDays(80), qty: 900, mrp: 3.2 }, { batch: 'MET2509', expiry: addDays(520), qty: 1500, mrp: 3.2 }] },
  { id: 'M04', name: 'Atorvastatin 10 mg', generic: 'Atorvastatin', category: 'Tablet', hsn: '30049099', gst: 12, reorder: 200, batches: [{ batch: 'ATV2504', expiry: addDays(300), qty: 640, mrp: 6.0 }] },
  { id: 'M05', name: 'Pantoprazole 40 mg', generic: 'Pantoprazole', category: 'Tablet', hsn: '30049099', gst: 12, reorder: 300, batches: [{ batch: 'PAN2505', expiry: addDays(20), qty: 90, mrp: 7.5 }] },
  { id: 'M06', name: 'Ceftriaxone 1 g Inj.', generic: 'Ceftriaxone', category: 'Injection', hsn: '30042019', gst: 12, reorder: 100, batches: [{ batch: 'CFT2506', expiry: addDays(200), qty: 75, mrp: 62.0 }] },
  { id: 'M07', name: 'Furosemide 40 mg Inj.', generic: 'Furosemide', category: 'Injection', hsn: '30049099', gst: 12, reorder: 50, batches: [{ batch: 'FUR2502', expiry: addDays(150), qty: 140, mrp: 14.0 }] },
  { id: 'M08', name: 'Cetirizine 10 mg', generic: 'Cetirizine', category: 'Tablet', hsn: '30049099', gst: 12, reorder: 300, batches: [{ batch: 'CET2508', expiry: addDays(610), qty: 1100, mrp: 1.8 }] },
]
export const purchaseOrders = [
  { id: 'PO-7001', supplierId: 'S01', date: addDays(-6), items: [{ medicineId: 'M02', qty: 500, rate: 6.1 }], status: 'Ordered' },
  { id: 'PO-7000', supplierId: 'S02', date: addDays(-15), items: [{ medicineId: 'M03', qty: 1500, rate: 2.3 }], status: 'Received' },
]
export const prescriptions = [
  { id: 'RX9001', patientId: 'HMS-2026-000101', patientName: 'Ravi Kumar', doctor: 'Dr. Suresh Babu', date: addDays(-1), items: [{ medicineId: 'M04', name: 'Atorvastatin 10 mg', dose: '0-0-1', days: 30, qty: 30 }, { medicineId: 'M03', name: 'Metformin 500 mg', dose: '1-0-1', days: 30, qty: 60 }], advice: 'Low-fat diet, walk 30 min daily.', dispensed: false },
  { id: 'RX9002', patientId: 'HMS-2026-000103', patientName: 'Arjun Vamsi', doctor: 'Dr. Priya Sharma', date: TODAY, items: [{ medicineId: 'M01', name: 'Paracetamol 500 mg', dose: '1-1-1', days: 3, qty: 9 }, { medicineId: 'M08', name: 'Cetirizine 10 mg', dose: '0-0-1', days: 5, qty: 5 }], advice: 'Plenty of fluids.', dispensed: false },
]

export const services = [
  { code: 'CONS-GEN', name: 'Consultation – General', category: 'Consultation', price: 500, gst: 0 },
  { code: 'CONS-SPL', name: 'Consultation – Specialist', category: 'Consultation', price: 900, gst: 0 },
  { code: 'ECG', name: 'ECG', category: 'Procedure', price: 300, gst: 0 },
  { code: 'XRAY', name: 'X-Ray Chest PA', category: 'Radiology', price: 450, gst: 0 },
  { code: 'ICU-DAY', name: 'ICU bed charge (per day)', category: 'Room', price: 8000, gst: 0 },
  { code: 'GEN-DAY', name: 'General ward (per day)', category: 'Room', price: 1500, gst: 0 },
  { code: 'PKG-NORMAL', name: 'Normal delivery package', category: 'Package', price: 35000, gst: 0 },
  { code: 'DRESS', name: 'Dressing', category: 'Procedure', price: 200, gst: 0 },
]
export const invoices = [
  { id: 'INV-26-1001', patientId: 'HMS-2026-000105', patientName: 'Mohammed Irfan', date: TODAY, type: 'IPD', ref: 'IP3001', items: [{ desc: 'ICU bed charge × 3 days', qty: 3, rate: 8000, gst: 0 }, { desc: 'Consultation – Specialist', qty: 3, rate: 900, gst: 0 }, { desc: 'Liver Function Test', qty: 1, rate: 650, gst: 0 }, { desc: 'Pharmacy – Furosemide 40 mg Inj. × 6', qty: 6, rate: 14, gst: 12 }], deposit: 30000, payments: [], discount: 0, insurance: { tpa: 'Star Health TPA', status: 'Pre-auth approved', amount: 20000 } },
  { id: 'INV-26-1002', patientId: 'HMS-2026-000101', patientName: 'Ravi Kumar', date: addDays(-1), type: 'OPD', ref: 'V1002', items: [{ desc: 'Consultation – Specialist', qty: 1, rate: 900, gst: 0 }, { desc: 'Lipid Profile', qty: 1, rate: 600, gst: 0 }, { desc: 'ECG', qty: 1, rate: 300, gst: 0 }], deposit: 0, payments: [{ at: addDays(-1), method: 'UPI', amount: 1000, ref: 'DEMO-UPI-1' }], discount: 0, insurance: null },
  { id: 'INV-26-1003', patientId: 'HMS-2026-000103', patientName: 'Arjun Vamsi', date: TODAY, type: 'OPD', ref: 'V1005', items: [{ desc: 'Consultation – General', qty: 1, rate: 500, gst: 0 }, { desc: 'Complete Blood Count', qty: 1, rate: 350, gst: 0 }], deposit: 0, payments: [{ at: TODAY, method: 'Cash', amount: 850, ref: 'RCPT-DEMO-3' }], discount: 0, insurance: null },
]
export const adjustments = [
  { id: 'ADJ-01', type: 'Discount', invoiceId: 'INV-26-1002', amount: 100, reason: 'Senior citizen', requestedBy: 'Kiran Kumar', status: 'Pending approval' },
  { id: 'ADJ-02', type: 'Refund', invoiceId: 'INV-26-1003', amount: 350, reason: 'Test cancelled', requestedBy: 'Venkat Reddy', status: 'Approved' },
]

const empRoles = [['Lakshmi Devi', 'Staff Nurse', 'Nursing'], ['Kiran Kumar', 'Receptionist', 'Front Office'], ['Suresh Naidu', 'Lab Technician', 'Laboratory'], ['Fathima Begum', 'Pharmacist', 'Pharmacy'], ['Venkat Reddy', 'Accountant', 'Accounts'], ['Divya Menon', 'HR Manager', 'HR'], ['Ramesh Babu', 'Ward Boy', 'Nursing'], ['Swathi K', 'Staff Nurse', 'Nursing'], ['Priya Sharma', 'Consultant', 'General Medicine'], ['Suresh Babu', 'Consultant', 'Cardiology']]
export const employees = empRoles.map(([name, designation, dept], i) => ({ id: `E${101 + i}`, name, designation, dept, joined: addDays(-900 + i * 60), phone: `91000 ${String(20000 + i * 17)}`, qualification: designation.includes('Nurse') ? 'B.Sc Nursing' : designation === 'Consultant' ? 'MBBS, MD' : 'Graduate', basic: [22000, 18000, 24000, 26000, 30000, 45000, 12000, 22000, 120000, 150000][i], leaveBalance: 12 - (i % 5) }))
export const attendance = employees.map((e, i) => ({ employeeId: e.id, name: e.name, date: TODAY, status: i === 6 ? 'Absent' : i === 3 ? 'On leave' : 'Present', inTime: i === 6 || i === 3 ? '' : `0${8 + (i % 2)}:${String(i * 5).padStart(2, '0')}` }))
const shiftNames = ['Morning', 'Evening', 'Night']
export const roster = employees.slice(0, 8).map((e, i) => ({ employeeId: e.id, name: e.name, week: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, j) => (j === (i % 7) ? 'Off' : shiftNames[(i + j) % 3])) }))
export const leaveRequests = [
  { id: 'LV-1', employeeId: 'E104', name: 'Fathima Begum', type: 'Casual', from: TODAY, to: TODAY, reason: 'Family function', status: 'Approved' },
  { id: 'LV-2', employeeId: 'E108', name: 'Swathi K', type: 'Sick', from: addDays(1), to: addDays(2), reason: 'Fever', status: 'Pending' },
  { id: 'LV-3', employeeId: 'E102', name: 'Kiran Kumar', type: 'Earned', from: addDays(10), to: addDays(14), reason: 'Travel', status: 'Pending' },
]

export const notifications = [
  { id: 1, channel: 'SMS', to: 'Ravi Kumar', text: 'Appointment confirmed with Dr. Suresh Babu', at: TODAY + ' 08:12', status: 'Queued (demo – not sent)' },
  { id: 2, channel: 'Email', to: 'Ravi Kumar', text: 'Your Lipid Profile report is ready', at: TODAY + ' 08:40', status: 'Queued (demo – not sent)' },
  { id: 3, channel: 'System', to: 'Pharmacy', text: 'Paracetamol batch PCM2401 has expired', at: TODAY + ' 07:00', status: 'Shown' },
  { id: 4, channel: 'System', to: 'Lab', text: 'LFT for IP3001 awaiting doctor approval', at: TODAY + ' 09:15', status: 'Shown' },
]
export const auditLogs = [
  { at: TODAY + ' 09:42', user: 'Kiran Kumar', role: 'Receptionist', action: 'CREATE', entity: 'Patient HMS-2026-000115', ip: '10.0.0.21' },
  { at: TODAY + ' 09:31', user: 'Dr. Priya Sharma', role: 'Doctor', action: 'CREATE', entity: 'Prescription RX9002', ip: '10.0.0.34' },
  { at: TODAY + ' 09:15', user: 'Suresh Naidu', role: 'Lab Technician', action: 'UPDATE', entity: 'Lab order L5003 results', ip: '10.0.0.41' },
  { at: TODAY + ' 08:55', user: 'Venkat Reddy', role: 'Accountant', action: 'APPROVE', entity: 'Refund ADJ-02', ip: '10.0.0.18' },
  { at: TODAY + ' 08:20', user: 'Anitha Rao', role: 'Hospital Admin', action: 'UPDATE', entity: 'Ward ICU charges', ip: '10.0.0.10' },
]
export const revenueDaily = Array.from({ length: 14 }, (_, i) => { const d = new Date(today); d.setDate(d.getDate() - 13 + i); return { date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), OPD: 42000 + ((i * 7919) % 18000), IPD: 95000 + ((i * 3571) % 40000), Lab: 18000 + ((i * 2741) % 9000), Pharmacy: 31000 + ((i * 1931) % 12000) } })
export const hospitalProfile = { name: 'MedCare Hospital (Demo)', address: 'Demo address, Andhra Pradesh, India', phone: '0863 000 0000', email: 'info@medcare.example', gstin: '37AAAAA0000A1Z0 (sample)', branches: ['Main campus'] }

// Dashboard sample analytics (hospital-wide demo totals, separate from the sample record lists above)
export const hospitalTotals = { patients: 12540, patientsTrend: 12, doctors: 245, doctorsTrend: 5, appointments: 842, appointmentsTrend: 8, admissions: 128, admissionsTrend: 6, bedsAvailable: 86, bedsTotal: 120, occupancy: 78 }
export const overview30 = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(today); d.setDate(d.getDate() - 29 + i)
  const w = Math.sin(i / 3.2) * 90 + Math.sin(i / 1.7) * 40
  return { date: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), Patients: Math.round(1080 + w + i * 5), Appointments: Math.round(720 + w * 0.7 + i * 3), Admissions: Math.round(120 + Math.sin(i / 2.5) * 12) }
})
export const departmentLoad = [{ name: 'General Medicine', value: 28 }, { name: 'Surgery', value: 24 }, { name: 'Pediatrics', value: 20 }, { name: 'Cardiology', value: 16 }, { name: 'Others', value: 12 }]
export const kpiSpark = (seed) => Array.from({ length: 12 }, (_, i) => ({ v: 50 + Math.sin(i / 1.6 + seed) * 18 + Math.cos(i / 2.3 + seed * 2) * 10 + i * 1.5 }))
