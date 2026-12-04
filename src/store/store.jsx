import { createContext, useContext, useState, useCallback } from 'react'
import * as demo from '../data/demo'
import { isApiConfigured, setTokens } from '../api/client'
import { authApi, appointmentApi, opdApi, ipdApi, labApi, pharmacyApi, billingApi, patientApi } from '../api/services'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)
const clone = (x) => JSON.parse(JSON.stringify(x))
const now = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })

// Call the live API when configured; errors bubble to the caller so the UI can show them.
async function tryApi(fn) { if (isApiConfigured()) return fn() }

export function StoreProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(sessionStorage.getItem('hms_user') || localStorage.getItem('hms_user') || 'null') } catch { return null } })
  const [db, setDb] = useState(() => ({
    patients: clone(demo.patients), visits: clone(demo.visits), documents: clone(demo.documents), appointments: clone(demo.appointments),
    admissions: clone(demo.admissions), beds: clone(demo.beds), labOrders: clone(demo.labOrders), medicines: clone(demo.medicines),
    purchaseOrders: clone(demo.purchaseOrders), prescriptions: clone(demo.prescriptions), invoices: clone(demo.invoices),
    adjustments: clone(demo.adjustments), leaveRequests: clone(demo.leaveRequests), attendance: clone(demo.attendance),
    notifications: clone(demo.notifications), auditLogs: clone(demo.auditLogs), doctorLeaves: clone(demo.doctorLeaves),
    services: clone(demo.services), sales: [], stockAdjustments: [], claims: [],
  }))
  const [toasts, setToasts] = useState([])
  const toast = useCallback((msg, type = 'success') => { const id = Math.random(); setToasts((t) => [...t, { id, msg, type }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500) }, [])

  const update = (fn) => setDb((d) => { const n = { ...d }; fn(n); return n })
  const audit = (n, action, entity) => { n.auditLogs = [{ at: `${demo.TODAY} ${now()}`, user: user?.name || 'System', role: demo.ROLES[user?.role] || '', action, entity, ip: 'demo' }, ...n.auditLogs] }
  const notify = (n, channel, to, text) => { n.notifications = [{ id: Date.now() + Math.random(), channel, to, text, at: `${demo.TODAY} ${now()}`, status: channel === 'System' ? 'Shown' : 'Queued (demo – not sent)' }, ...n.notifications] }

  const save = (u, remember) => { try { sessionStorage.setItem('hms_user', JSON.stringify(u)); remember ? localStorage.setItem('hms_user', JSON.stringify(u)) : localStorage.removeItem('hms_user') } catch {} }
  const login = async ({ role, username, password, remember }) => {
    if (isApiConfigured() && username) {
      const t = await authApi.login(username, password); setTokens(t)
      const u = { name: t.user?.name || username, role: t.user?.role || role, ...t.user }
      setUser(u); save(u, remember); return u
    }
    const u = { ...demo.demoUsers[role], demo: true }; setUser(u); save(u, remember); return u
  }
  const logout = () => { setTokens(null); try { sessionStorage.removeItem('hms_user'); localStorage.removeItem('hms_user') } catch {}; setUser(null) }

  const actions = {
    async registerPatient(p, emergency = false) {
      await tryApi(() => patientApi.create(p))
      let id
      update((n) => { id = `HMS-2026-${String(101 + n.patients.length).padStart(6, '0')}`; n.patients = [{ allergies: [], chronic: [], surgeries: [], medications: [], family: '', status: 'Active', registeredOn: demo.TODAY, ...p, id, emergency }, ...n.patients]; audit(n, 'CREATE', `Patient ${id}${emergency ? ' (emergency)' : ''}`) })
      return id
    },
    async updatePatient(id, p) { await tryApi(() => patientApi.update(id, p)); update((n) => { n.patients = n.patients.map((x) => (x.id === id ? { ...x, ...p, emergency: false } : x)); audit(n, 'UPDATE', `Patient ${id}`) }) },
    addDocument(patientId, name) { update((n) => { n.documents = [{ patientId, name, date: demo.TODAY }, ...n.documents] }) },
    async bookAppointment(a) {
      await tryApi(() => appointmentApi.book(a))
      let created
      update((n) => {
        const same = n.appointments.filter((x) => x.doctorId === a.doctorId && x.date === a.date)
        const token = `${a.doctorId.slice(-1)}${String(same.length + 1).padStart(2, '0')}`
        created = { ...a, id: `A${2001 + n.appointments.length}`, token, status: 'Booked', notify: 'Confirmation SMS/email queued (demo – not sent)', history: [{ at: `${demo.TODAY} ${now()}`, event: `Booked (${a.type})` }] }
        n.appointments = [...n.appointments, created]; notify(n, 'SMS', a.patientName, `Appointment ${a.date} ${a.slot} with ${a.doctorName}, token ${token}`); audit(n, 'CREATE', `Appointment ${created.id}`)
      })
      return created
    },
    async cancelAppointment(id, reason) { await tryApi(() => appointmentApi.cancel(id, reason)); update((n) => { n.appointments = n.appointments.map((a) => (a.id === id ? { ...a, status: 'Cancelled', notify: 'Cancellation SMS queued (demo – not sent)', history: [...a.history, { at: `${demo.TODAY} ${now()}`, event: `Cancelled: ${reason}` }] } : a)); audit(n, 'CANCEL', `Appointment ${id}`) }) },
    async rescheduleAppointment(id, date, slot, reason) { await tryApi(() => appointmentApi.reschedule(id, { date, slot, reason })); update((n) => { n.appointments = n.appointments.map((a) => (a.id === id ? { ...a, date, slot, status: 'Booked', notify: 'Reschedule SMS queued (demo – not sent)', history: [...a.history, { at: `${demo.TODAY} ${now()}`, event: `Rescheduled to ${date} ${slot}: ${reason}` }] } : a)); audit(n, 'UPDATE', `Appointment ${id} rescheduled`) }) },
    setAppointmentStatus(id, status) { update((n) => { n.appointments = n.appointments.map((a) => (a.id === id ? { ...a, status, history: [...a.history, { at: `${demo.TODAY} ${now()}`, event: status }] } : a)) }) },
    async saveConsultation(c) {
      await tryApi(async () => { const v = await opdApi.createVisit(c); await opdApi.savePrescription(v.id, c.prescription) })
      update((n) => {
        const vid = `V${1001 + n.visits.length}`
        n.visits = [{ id: vid, patientId: c.patientId, date: demo.TODAY, doctor: c.doctorName, type: 'OPD', diagnosis: c.diagnosis, notes: c.notes, vitals: c.vitals }, ...n.visits]
        if (c.prescription.items.length) n.prescriptions = [{ id: `RX${9001 + n.prescriptions.length}`, patientId: c.patientId, patientName: c.patientName, doctor: c.doctorName, date: demo.TODAY, items: c.prescription.items, advice: c.prescription.advice, dispensed: false }, ...n.prescriptions]
        c.labTests.forEach((t, i) => { n.labOrders = [{ id: `L${5001 + n.labOrders.length + i}`, patientId: c.patientId, patientName: c.patientName, test: t, orderedBy: c.doctorName, source: 'OPD', date: demo.TODAY, status: 'Pending', barcode: '', results: {}, approval: 'Pending' }, ...n.labOrders] })
        n.invoices = [{ id: `INV-26-${1001 + n.invoices.length}`, patientId: c.patientId, patientName: c.patientName, date: demo.TODAY, type: 'OPD', ref: vid, items: [{ desc: 'Consultation fee', qty: 1, rate: c.fee, gst: 0 }], deposit: 0, payments: [], discount: 0, insurance: null }, ...n.invoices]
        if (c.appointmentId) n.appointments = n.appointments.map((a) => (a.id === c.appointmentId ? { ...a, status: 'Completed' } : a))
        audit(n, 'CREATE', `OPD visit ${vid}`)
      })
      if (c.followUp) await actions.bookAppointment({ patientId: c.patientId, patientName: c.patientName, doctorId: c.doctorId, doctorName: c.doctorName, dept: c.dept, date: c.followUp, slot: c.followUpSlot, type: 'Follow-up' })
    },
    async admit(a) {
      await tryApi(() => ipdApi.admit(a))
      update((n) => {
        const id = `IP${3001 + n.admissions.length}`; const bed = n.beds.find((b) => b.id === a.bedId)
        n.admissions = [{ ...a, id, status: 'Admitted', admittedOn: demo.TODAY, transfers: [{ at: demo.TODAY, from: '—', to: bed.label, by: user?.name }], notes: [] }, ...n.admissions]
        n.beds = n.beds.map((b) => (b.id === a.bedId ? { ...b, status: 'Occupied', patientId: a.patientId } : b))
        n.patients = n.patients.map((p) => (p.id === a.patientId ? { ...p, status: 'Admitted' } : p)); audit(n, 'CREATE', `Admission ${id}`)
      })
    },
    transfer(admissionId, toBedId) {
      update((n) => {
        const ad = n.admissions.find((x) => x.id === admissionId); const from = n.beds.find((b) => b.id === ad.bedId); const to = n.beds.find((b) => b.id === toBedId)
        n.beds = n.beds.map((b) => (b.id === from.id ? { ...b, status: 'Cleaning', patientId: null } : b.id === to.id ? { ...b, status: 'Occupied', patientId: ad.patientId } : b))
        n.admissions = n.admissions.map((x) => (x.id === admissionId ? { ...x, bedId: toBedId, transfers: [...x.transfers, { at: demo.TODAY, from: from.label, to: to.label, by: user?.name }] } : x)); audit(n, 'UPDATE', `Transfer ${admissionId} → ${to.label}`)
      })
    },
    addTreatmentNote(admissionId, note) { update((n) => { n.admissions = n.admissions.map((x) => (x.id === admissionId ? { ...x, notes: [...x.notes, { ...note, at: `${demo.TODAY} ${now()}`, by: user?.name }] } : x)) }) },
    async discharge(admissionId, summary) {
      await tryApi(() => ipdApi.discharge(admissionId, summary))
      update((n) => {
        const ad = n.admissions.find((x) => x.id === admissionId)
        n.admissions = n.admissions.map((x) => (x.id === admissionId ? { ...x, status: 'Discharged', dischargedOn: demo.TODAY, summary } : x))
        n.beds = n.beds.map((b) => (b.id === ad.bedId ? { ...b, status: 'Cleaning', patientId: null } : b))
        n.patients = n.patients.map((p) => (p.id === ad.patientId ? { ...p, status: 'Active' } : p)); audit(n, 'UPDATE', `Discharge ${admissionId}`)
      })
    },
    setBedStatus(bedId, status) { update((n) => { n.beds = n.beds.map((b) => (b.id === bedId ? { ...b, status } : b)) }) },
    async createLabOrder(o) { await tryApi(() => labApi.createOrder(o)); update((n) => { n.labOrders = [{ ...o, id: `L${5001 + n.labOrders.length}`, date: demo.TODAY, status: 'Pending', barcode: '', results: {}, approval: 'Pending' }, ...n.labOrders]; audit(n, 'CREATE', 'Lab order') }) },
    advanceLab(id, patch) { update((n) => { n.labOrders = n.labOrders.map((o) => (o.id === id ? { ...o, ...patch } : o)); audit(n, 'UPDATE', `Lab order ${id}: ${patch.status || 'results'}`) }) },
    async approveLab(id) { await tryApi(() => labApi.approve(id)); update((n) => { const o = n.labOrders.find((x) => x.id === id); n.labOrders = n.labOrders.map((x) => (x.id === id ? { ...x, approval: 'Approved', approvedBy: user?.name } : x)); notify(n, 'SMS', o.patientName, `Your ${o.test} report is ready`); audit(n, 'APPROVE', `Lab report ${id}`) }) },
    async dispense(rxId, lines, patient) {
      await tryApi(() => pharmacyApi.sale({ prescription: rxId, lines }))
      update((n) => {
        lines.forEach((l) => { n.medicines = n.medicines.map((m) => (m.id === l.medicineId ? { ...m, batches: m.batches.map((b) => (b.batch === l.batch ? { ...b, qty: b.qty - l.qty } : b)) } : m)) })
        if (rxId) n.prescriptions = n.prescriptions.map((r) => (r.id === rxId ? { ...r, dispensed: true } : r))
        const id = `PH-${4001 + n.sales.length}`; n.sales = [{ id, patient, date: demo.TODAY, lines }, ...n.sales]; audit(n, 'CREATE', `Pharmacy sale ${id}`)
      })
    },
    receivePO(poId) { update((n) => { const po = n.purchaseOrders.find((p) => p.id === poId); po.items.forEach((it, i) => { n.medicines = n.medicines.map((m) => (m.id === it.medicineId ? { ...m, batches: [...m.batches, { batch: `GRN${poId.slice(-4)}${i}`, expiry: `${new Date().getFullYear() + 2}-06-30`, qty: it.qty, mrp: +(it.rate * 1.35).toFixed(2) }] } : m)) }); n.purchaseOrders = n.purchaseOrders.map((p) => (p.id === poId ? { ...p, status: 'Received' } : p)); audit(n, 'UPDATE', `Goods receipt ${poId}`) }) },
    createPO(po) { update((n) => { n.purchaseOrders = [{ ...po, id: `PO-${7001 + n.purchaseOrders.length}`, date: demo.TODAY, status: 'Ordered' }, ...n.purchaseOrders] }) },
    adjustStock(medicineId, batch, delta, reason) { update((n) => { n.medicines = n.medicines.map((m) => (m.id === medicineId ? { ...m, batches: m.batches.map((b) => (b.batch === batch ? { ...b, qty: Math.max(0, b.qty + delta) } : b)) } : m)); n.stockAdjustments = [{ medicineId, batch, delta, reason, at: demo.TODAY, by: user?.name }, ...n.stockAdjustments]; audit(n, 'UPDATE', `Stock adjustment ${batch} (${delta})`) }) },
    addMedicine(m) { update((n) => { n.medicines = [...n.medicines, { ...m, id: `M${String(n.medicines.length + 1).padStart(2, '0')}`, batches: [] }] }) },
    async recordPayment(invoiceId, p) { await tryApi(() => billingApi.recordPayment({ invoice: invoiceId, ...p })); update((n) => { n.invoices = n.invoices.map((i) => (i.id === invoiceId ? { ...i, payments: [...i.payments, { ...p, at: demo.TODAY, ref: p.ref || `RCPT-DEMO-${Date.now() % 100000}` }] } : i)); audit(n, 'CREATE', `Payment on ${invoiceId} (demo record)`) }) },
    async createInvoice(inv) { await tryApi(() => billingApi.createInvoice(inv)); let id; update((n) => { id = `INV-26-${1001 + n.invoices.length}`; n.invoices = [{ ...inv, id, date: demo.TODAY, payments: [], discount: 0, deposit: inv.deposit || 0 }, ...n.invoices]; audit(n, 'CREATE', `Invoice ${id}`) }); return id },
    requestAdjustment(a) { update((n) => { n.adjustments = [{ ...a, id: `ADJ-${String(n.adjustments.length + 1).padStart(2, '0')}`, requestedBy: user?.name, status: 'Pending approval' }, ...n.adjustments] }) },
    decideAdjustment(id, status) { update((n) => { const a = n.adjustments.find((x) => x.id === id); n.adjustments = n.adjustments.map((x) => (x.id === id ? { ...x, status, decidedBy: user?.name } : x)); if (status === 'Approved' && a.type === 'Discount') n.invoices = n.invoices.map((i) => (i.id === a.invoiceId ? { ...i, discount: i.discount + a.amount } : i)); audit(n, status.toUpperCase(), `${a.type} ${id}`) }) },
    setClaimStatus(invoiceId, status) { update((n) => { n.invoices = n.invoices.map((i) => (i.id === invoiceId && i.insurance ? { ...i, insurance: { ...i.insurance, status } } : i)) }) },
    addService(s) { update((n) => { n.services = [...n.services, s] }) },
    decideLeave(id, status) { update((n) => { n.leaveRequests = n.leaveRequests.map((l) => (l.id === id ? { ...l, status } : l)); audit(n, status.toUpperCase(), `Leave ${id}`) }) },
    applyLeave(l) { update((n) => { n.leaveRequests = [{ ...l, id: `LV-${n.leaveRequests.length + 1}`, status: 'Pending' }, ...n.leaveRequests] }) },
    markAttendance(employeeId, status) { update((n) => { n.attendance = n.attendance.map((a) => (a.employeeId === employeeId ? { ...a, status, inTime: status === 'Present' ? a.inTime || now() : '' } : a)) }) },
    addDoctorLeave(l) { update((n) => { n.doctorLeaves = [...n.doctorLeaves, l]; audit(n, 'CREATE', `Doctor leave ${l.doctorId} ${l.date}`) }) },
    markAllRead() { update((n) => { n.notifications = n.notifications.map((x) => ({ ...x, read: true })) }) },
  }

  return <Ctx.Provider value={{ user, login, logout, db, actions, toast, toasts, ...demo }}>{children}</Ctx.Provider>
}
