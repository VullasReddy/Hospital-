// Service layer mapped to the documented Django REST endpoints (spec section 7).
// Methods marked "planned" have no documented endpoint yet; the app uses demo data for them.
import { request } from './client'

export const authApi = { login: (username, password) => request('/api/auth/login/', { method: 'POST', body: { username, password } }) }
export const patientApi = {
  list: (params) => request('/api/patients/', { params }),
  create: (p) => request('/api/patients/', { method: 'POST', body: p }),
  ehr: (id) => request(`/api/patients/${id}/ehr/`),
  update: (id, p) => request(`/api/patients/${id}/`, { method: 'PATCH', body: p }), // planned
}
export const doctorApi = {
  list: () => request('/api/doctors/'),
  create: (d) => request('/api/doctors/', { method: 'POST', body: d }),
  update: (id, d) => request(`/api/doctors/${id}/`, { method: 'PATCH', body: d }),
  availability: (id, date) => request(`/api/doctors/${id}/availability/`, { params: { date } }),
}
export const appointmentApi = {
  book: (a) => request('/api/appointments/', { method: 'POST', body: a }),
  reschedule: (id, body) => request(`/api/appointments/${id}/reschedule/`, { method: 'PATCH', body }),
  cancel: (id, reason) => request(`/api/appointments/${id}/cancel/`, { method: 'POST', body: { reason } }),
  queue: (doctorId) => request(`/api/queue/${doctorId}/`),
}
export const opdApi = {
  createVisit: (v) => request('/api/opd/visits/', { method: 'POST', body: v }),
  savePrescription: (visitId, rx) => request(`/api/opd/visits/${visitId}/prescription/`, { method: 'POST', body: rx }),
}
export const ipdApi = {
  admit: (a) => request('/api/ipd/admissions/', { method: 'POST', body: a }),
  beds: (status) => request('/api/ipd/beds/', { params: { status } }),
  discharge: (id, body) => request(`/api/ipd/admissions/${id}/discharge/`, { method: 'POST', body }),
}
export const labApi = {
  createOrder: (o) => request('/api/lab/orders/', { method: 'POST', body: o }),
  approve: (id) => request(`/api/lab/results/${id}/approve/`, { method: 'POST' }),
}
export const pharmacyApi = {
  medicines: () => request('/api/pharmacy/medicines/'),
  addMedicine: (m) => request('/api/pharmacy/medicines/', { method: 'POST', body: m }),
  sale: (s) => request('/api/pharmacy/sales/', { method: 'POST', body: s }),
}
export const billingApi = {
  createInvoice: (i) => request('/api/billing/invoices/', { method: 'POST', body: i }),
  recordPayment: (p) => request('/api/billing/payments/', { method: 'POST', body: p }),
}
export const hrApi = { employees: () => request('/api/hr/employees/') }
export const dashboardApi = { summary: () => request('/api/dashboard/summary/') }
