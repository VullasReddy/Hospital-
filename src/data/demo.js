// Application configuration, reference masters, and auth role definitions.
// All sample/demo clinical, financial, HR, and analytics records have been removed.
const today = new Date()
export const iso = (d) => d.toISOString().slice(0, 10)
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
  patient: { id: 10, name: 'Patient User', role: 'patient', patientId: '' },
}

export const departments = ['General Medicine', 'Cardiology', 'Orthopaedics', 'Paediatrics', 'Gynaecology', 'Dermatology', 'ENT', 'Surgery']

export const doctors = []
export const doctorLeaves = []
export const doctorPerformance = []

export const patients = []
export const visits = []
export const documents = []

const slotsFor = (d) => {
  if (!d?.start || !d?.end || !d?.slot) return []
  const out = []
  let [h, m] = d.start.split(':').map(Number)
  const [eh, em] = d.end.split(':').map(Number)
  while (h * 60 + m < eh * 60 + em) {
    out.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
    m += d.slot
    h += Math.floor(m / 60)
    m %= 60
  }
  return out
}
export { slotsFor }

export const appointments = []

export const icd10 = [['E11.9', 'Type 2 diabetes mellitus without complications'], ['I10', 'Essential (primary) hypertension'], ['J06.9', 'Acute upper respiratory infection'], ['A09', 'Infectious gastroenteritis and colitis'], ['R50.9', 'Fever, unspecified'], ['M54.5', 'Low back pain'], ['K21.9', 'Gastro-oesophageal reflux disease'], ['J45.9', 'Asthma, unspecified'], ['N39.0', 'Urinary tract infection'], ['R07.9', 'Chest pain, unspecified']]

export const wards = []
export const rooms = []
export const beds = []
export const admissions = []

export const labTests = [
  { code: 'CBC', name: 'Complete Blood Count', sample: 'Blood (EDTA)', price: 350, params: [['Haemoglobin', 'g/dL', 12, 17], ['WBC', '×10³/µL', 4, 11], ['Platelets', '×10³/µL', 150, 450]] },
  { code: 'FBS', name: 'Fasting Blood Sugar', sample: 'Blood (Fluoride)', price: 120, params: [['Glucose (fasting)', 'mg/dL', 70, 100]] },
  { code: 'LFT', name: 'Liver Function Test', sample: 'Blood (Serum)', price: 650, params: [['SGOT', 'U/L', 5, 40], ['SGPT', 'U/L', 7, 56], ['Bilirubin total', 'mg/dL', 0.1, 1.2]] },
  { code: 'LIPID', name: 'Lipid Profile', sample: 'Blood (Serum)', price: 600, params: [['Total cholesterol', 'mg/dL', 0, 200], ['LDL', 'mg/dL', 0, 100], ['HDL', 'mg/dL', 40, 60]] },
  { code: 'TSH', name: 'Thyroid Stimulating Hormone', sample: 'Blood (Serum)', price: 400, params: [['TSH', 'µIU/mL', 0.4, 4.0]] },
  { code: 'URINE', name: 'Urine Routine', sample: 'Urine', price: 200, params: [['pH', '', 4.5, 8], ['Specific gravity', '', 1.005, 1.03]] },
]
export const labOrders = []

export const suppliers = []
export const medicines = []
export const purchaseOrders = []
export const prescriptions = []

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
export const invoices = []
export const adjustments = []

export const employees = []
export const attendance = []
export const roster = []
export const leaveRequests = []

export const notifications = []
export const auditLogs = []
export const revenueDaily = []
export const hospitalProfile = { name: 'MedCare Hospital', address: '', phone: '', email: '', gstin: '', branches: ['Main campus'] }

export const hospitalTotals = { patients: 0, patientsTrend: null, doctors: 0, doctorsTrend: null, appointments: 0, appointmentsTrend: null, admissions: 0, admissionsTrend: null, bedsAvailable: 0, bedsTotal: 0, occupancy: 0 }
export const overview30 = []
export const departmentLoad = []
export const kpiSpark = () => Array.from({ length: 12 }, () => ({ v: 0 }))
