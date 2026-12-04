// Service layer mapped to the Django REST + PostgreSQL endpoints.
import { request } from './client'

export const authApi = {
  login: (username, password) => request('/api/auth/login/', { method: 'POST', body: { username, password } }),
}

export const bootstrapApi = {
  get: () => request('/api/bootstrap/'),
}

export const patientApi = {
  list: (params) => request('/api/patients/', { params }),
  create: (p) => request('/api/patients/', { method: 'POST', body: p }),
  ehr: (id) => request(`/api/patients/${id}/ehr/`),
  update: (id, p) => request(`/api/patients/${id}/`, { method: 'PATCH', body: p }),
  addDocument: (id, name) => request(`/api/patients/${id}/documents/`, { method: 'POST', body: { name } }),
}

export const doctorApi = {
  list: () => request('/api/doctors/'),
  create: (d) => request('/api/doctors/', { method: 'POST', body: d }),
  availability: (id, date) => request(`/api/doctors/${id}/availability/`, { params: { date } }),
  addLeave: (id, leave) => request(`/api/doctors/${id}/leaves/`, { method: 'POST', body: leave }),
}

export const appointmentApi = {
  list: () => request('/api/appointments/'),
  book: (a) => request('/api/appointments/', { method: 'POST', body: a }),
  reschedule: (id, body) => request(`/api/appointments/${id}/reschedule/`, { method: 'PATCH', body }),
  cancel: (id, reason) => request(`/api/appointments/${id}/cancel/`, { method: 'POST', body: { reason } }),
  setStatus: (id, status) => request(`/api/appointments/${id}/status/`, { method: 'PATCH', body: { status } }),
  queue: (doctorId) => request(`/api/queue/${doctorId}/`),
}

export const opdApi = {
  createVisit: (v) => request('/api/opd/visits/', { method: 'POST', body: v }),
  savePrescription: (visitId, rx) => request(`/api/opd/visits/${visitId}/prescription/`, { method: 'POST', body: rx }),
  saveConsultation: (c) => request('/api/opd/consultations/', { method: 'POST', body: c }),
}

export const ipdApi = {
  admit: (a) => request('/api/ipd/admissions/', { method: 'POST', body: a }),
  beds: (status) => request('/api/ipd/beds/', { params: { status } }),
  setBedStatus: (bedId, status) => request(`/api/ipd/beds/${bedId}/status/`, { method: 'PATCH', body: { status } }),
  transfer: (id, toBedId) => request(`/api/ipd/admissions/${id}/transfer/`, { method: 'POST', body: { toBedId } }),
  addNote: (id, note) => request(`/api/ipd/admissions/${id}/notes/`, { method: 'POST', body: note }),
  discharge: (id, body) => request(`/api/ipd/admissions/${id}/discharge/`, { method: 'POST', body }),
}

export const labApi = {
  createOrder: (o) => request('/api/lab/orders/', { method: 'POST', body: o }),
  updateOrder: (id, patch) => request(`/api/lab/orders/${id}/`, { method: 'PATCH', body: patch }),
  approve: (id) => request(`/api/lab/results/${id}/approve/`, { method: 'POST' }),
}

export const pharmacyApi = {
  medicines: () => request('/api/pharmacy/medicines/'),
  addMedicine: (m) => request('/api/pharmacy/medicines/', { method: 'POST', body: m }),
  sale: (s) => request('/api/pharmacy/sales/', { method: 'POST', body: s }),
  createPO: (po) => request('/api/pharmacy/purchase-orders/', { method: 'POST', body: po }),
  receivePO: (id) => request(`/api/pharmacy/purchase-orders/${id}/receive/`, { method: 'POST' }),
  adjustStock: (adj) => request('/api/pharmacy/stock-adjustments/', { method: 'POST', body: adj }),
}

export const billingApi = {
  createInvoice: (i) => request('/api/billing/invoices/', { method: 'POST', body: i }),
  recordPayment: (p) => request('/api/billing/payments/', { method: 'POST', body: p }),
  requestAdjustment: (a) => request('/api/billing/adjustments/', { method: 'POST', body: a }),
  decideAdjustment: (id, status) => request(`/api/billing/adjustments/${id}/decide/`, { method: 'POST', body: { status } }),
  setClaimStatus: (invoiceId, status) => request(`/api/billing/invoices/${invoiceId}/claim/`, { method: 'PATCH', body: { status } }),
  addService: (s) => request('/api/billing/services/', { method: 'POST', body: s }),
}

export const hrApi = {
  employees: () => request('/api/hr/employees/'),
  applyLeave: (l) => request('/api/hr/leaves/', { method: 'POST', body: l }),
  decideLeave: (id, status) => request(`/api/hr/leaves/${id}/decide/`, { method: 'POST', body: { status } }),
  markAttendance: (employeeId, status) => request('/api/hr/attendance/', { method: 'POST', body: { employeeId, status } }),
}

export const notificationApi = {
  markAllRead: () => request('/api/notifications/mark-all-read/', { method: 'POST' }),
}

export const settingsApi = {
  updateProfile: (profile) => request('/api/settings/profile/', { method: 'PATCH', body: profile }),
}

export const dashboardApi = {
  summary: () => request('/api/dashboard/summary/'),
}
