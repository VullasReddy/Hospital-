import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import * as demo from '../data/demo'
import { isApiConfigured, setTokens } from '../api/client'
import { authApi, doctorApi, appointmentApi, opdApi, ipdApi, labApi, pharmacyApi, billingApi, patientApi } from '../api/services'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)
const clone = (x) => JSON.parse(JSON.stringify(x))
const now = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })

const DB_KEY = 'hms_db_v1'
const defaultDb = () => ({
  doctors: clone(demo.doctors), wards: clone(demo.wards), rooms: clone(demo.rooms),
  patients: clone(demo.patients), visits: clone(demo.visits), documents: clone(demo.documents), appointments: clone(demo.appointments),
  admissions: clone(demo.admissions), beds: clone(demo.beds), labOrders: clone(demo.labOrders), medicines: clone(demo.medicines),
  purchaseOrders: clone(demo.purchaseOrders), prescriptions: clone(demo.prescriptions), invoices: clone(demo.invoices),
  adjustments: clone(demo.adjustments), leaveRequests: clone(demo.leaveRequests), attendance: clone(demo.attendance),
  notifications: clone(demo.notifications), auditLogs: clone(demo.auditLogs), doctorLeaves: clone(demo.doctorLeaves),
  services: clone(demo.services), sales: [], stockAdjustments: [], claims: [],
})

// Call the live API when configured; errors bubble to the caller so the UI can show them.
async function tryApi(fn) { if (isApiConfigured()) return fn() }

export function StoreProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(sessionStorage.getItem('hms_user') || localStorage.getItem('hms_user') || 'null') } catch { return null } })
  const [db, setDb] = useState(() => {
    try {
      const saved = localStorage.getItem(DB_KEY)
      if (saved) return { ...defaultDb(), ...JSON.parse(saved) }
    } catch {}
    return defaultDb()
  })
  const [toasts, setToasts] = useState([])
  const toast = useCallback((msg, type = 'success') => { const id = Math.random(); setToasts((t) => [...t, { id, msg, type }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500) }, [])

  const update = (fn) => setDb((d) => { const n = { ...d }; fn(n); try { localStorage.setItem(DB_KEY, JSON.stringify(n)) } catch {}; return n })

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === DB_KEY && e.newValue) {
        try { setDb({ ...defaultDb(), ...JSON.parse(e.newValue) }) } catch {}
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    if (!isApiConfigured() || !user) return
    Promise.allSettled([patientApi.list(), doctorApi.list()]).then(([pRes, dRes]) => {
      const pList = pRes.status === 'fulfilled' ? (Array.isArray(pRes.value) ? pRes.value : Array.isArray(pRes.value?.results) ? pRes.value.results : null) : null
      const dList = dRes.status === 'fulfilled' ? (Array.isArray(dRes.value) ? dRes.value : Array.isArray(dRes.value?.results) ? dRes.value.results : null) : null
      if (!pList?.length && !dList?.length) return
      update((n) => {
        if (pList?.length) {
          const seenP = new Set(n.patients.map((p) => String(p.id)))
          const mergedP = [...n.patients]
          pList.forEach((p) => { if (p?.id != null && !seenP.has(String(p.id))) { seenP.add(String(p.id)); mergedP.push(p) } })
          n.patients = mergedP
        }
        if (dList?.length) {
          const seenD = new Set(n.doctors.map((d) => String(d.id)))
          const mergedD = [...n.doctors]
          dList.forEach((d) => { if (d?.id != null && !seenD.has(String(d.id))) { seenD.add(String(d.id)); mergedD.push(d) } })
          n.doctors = mergedD
        }
      })
    })
  }, [user?.id])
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
      const apiRes = await tryApi(() => patientApi.create(p))
      let id
      update((n) => {
        const nextNum = n.patients.reduce((m, x) => { const num = Number(String(x.id || '').split('-').pop()); return isNaN(num) ? m : Math.max(m, num) }, 100) + 1
        id = apiRes?.id || `HMS-2026-${String(nextNum).padStart(6, '0')}`
        n.patients = [{ allergies: [], chronic: [], surgeries: [], medications: [], family: '', status: 'Active', registeredOn: demo.TODAY, ...p, id, emergency }, ...n.patients]
        audit(n, 'CREATE', `Patient ${id}${emergency ? ' (emergency)' : ''}`)
      })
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
        const id = `IP${3001 + n.admissions.length}`; const bed = n.beds.find((b) => String(b.id) === String(a.bedId))
        n.admissions = [{ ...a, id, status: 'Admitted', admittedOn: demo.TODAY, transfers: [{ at: demo.TODAY, from: '—', to: bed?.label || '', by: user?.name }], notes: [] }, ...n.admissions]
        n.beds = n.beds.map((b) => (String(b.id) === String(a.bedId) ? { ...b, status: 'Occupied', patientId: a.patientId } : b))
        n.patients = n.patients.map((p) => (String(p.id) === String(a.patientId) ? { ...p, status: 'Admitted' } : p)); audit(n, 'CREATE', `Admission ${id}`)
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
    setBedStatus(bedId, status) { update((n) => { n.beds = n.beds.map((b) => (b.id === bedId ? { ...b, status } : b)); audit(n, 'UPDATE', `Bed ${bedId} → ${status}`) }) },
    addWard(w) {
      const code = String(w.code || '').trim().toLowerCase()
      const name = String(w.name || '').trim().toLowerCase()
      if (db.wards.some((x) => String(x.code || '').trim().toLowerCase() === code || String(x.name || '').trim().toLowerCase() === name)) {
        throw new Error('A ward with this name or code already exists.')
      }
      let id
      update((n) => {
        const nextNum = n.wards.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, '')) || 0), 0) + 1
        id = `W${nextNum}`
        n.wards = [...n.wards, { ...w, id, name: w.name.trim(), code: w.code.trim(), charge: Number(w.charge) || 0, status: w.status || 'Active' }]
        audit(n, 'CREATE', `Ward ${w.name.trim()} (${w.code.trim()})`)
      })
      return id
    },
    updateWard(id, patch) {
      const code = String(patch.code || '').trim().toLowerCase()
      const name = String(patch.name || '').trim().toLowerCase()
      if (db.wards.some((x) => x.id !== id && (String(x.code || '').trim().toLowerCase() === code || String(x.name || '').trim().toLowerCase() === name))) {
        throw new Error('Another ward already uses this name or code.')
      }
      update((n) => {
        n.wards = n.wards.map((x) => (x.id === id ? { ...x, ...patch, name: patch.name.trim(), code: patch.code.trim(), charge: Number(patch.charge) || 0 } : x))
        n.beds = n.beds.map((b) => (b.wardId === id ? { ...b, ward: patch.name.trim() } : b))
        audit(n, 'UPDATE', `Ward ${id}`)
      })
    },
    deleteWard(id) {
      if (db.beds.some((b) => b.wardId === id && b.status === 'Occupied')) throw new Error('Cannot delete ward with occupied beds. Discharge or transfer patients first.')
      update((n) => {
        n.wards = n.wards.filter((x) => x.id !== id)
        n.rooms = n.rooms.filter((r) => r.wardId !== id)
        n.beds = n.beds.filter((b) => b.wardId !== id)
        audit(n, 'DELETE', `Ward ${id}`)
      })
    },
    addRoom(r) {
      const num = String(r.roomNumber || '').trim().toLowerCase()
      if (db.rooms.some((x) => x.wardId === r.wardId && String(x.roomNumber || x.id || '').trim().toLowerCase() === num)) {
        throw new Error('This room number already exists in the selected ward.')
      }
      let id
      update((n) => {
        const nextNum = n.rooms.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, '')) || 0), 0) + 1
        id = `RM${nextNum}`
        n.rooms = [...n.rooms, { ...r, id, roomNumber: r.roomNumber.trim(), bedCount: Number(r.bedCount) || 0, tariff: Number(r.tariff) || 0 }]
        audit(n, 'CREATE', `Room ${r.roomNumber.trim()}`)
      })
      return id
    },
    updateRoom(id, patch) {
      const num = String(patch.roomNumber || '').trim().toLowerCase()
      if (db.rooms.some((x) => x.id !== id && x.wardId === patch.wardId && String(x.roomNumber || x.id || '').trim().toLowerCase() === num)) {
        throw new Error('Another room in this ward already uses this room number.')
      }
      update((n) => {
        const w = n.wards.find((x) => x.id === patch.wardId)
        n.rooms = n.rooms.map((x) => (x.id === id ? { ...x, ...patch, roomNumber: patch.roomNumber.trim(), bedCount: Number(patch.bedCount) || 0, tariff: Number(patch.tariff) || 0 } : x))
        n.beds = n.beds.map((b) => (b.roomId === id ? { ...b, roomNumber: patch.roomNumber.trim(), wardId: patch.wardId, ward: w?.name || b.ward } : b))
        audit(n, 'UPDATE', `Room ${id}`)
      })
    },
    deleteRoom(id) {
      if (db.beds.some((b) => b.roomId === id && b.status === 'Occupied')) throw new Error('Cannot delete room with occupied beds.')
      update((n) => {
        n.rooms = n.rooms.filter((x) => x.id !== id)
        n.beds = n.beds.filter((b) => b.roomId !== id)
        audit(n, 'DELETE', `Room ${id}`)
      })
    },
    addBed(b) {
      const lbl = String(b.label || '').trim().toLowerCase()
      if (db.beds.some((x) => String(x.label || '').trim().toLowerCase() === lbl)) {
        throw new Error('A bed with this bed number already exists.')
      }
      let id
      update((n) => {
        const nextNum = n.beds.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, '')) || 0), 0) + 1
        id = `B${nextNum}`
        const w = n.wards.find((x) => x.id === b.wardId)
        const r = n.rooms.find((x) => x.id === b.roomId)
        n.beds = [...n.beds, { id, label: b.label.trim(), bedNumber: b.label.trim(), wardId: b.wardId, ward: w?.name || '', roomId: b.roomId || '', roomNumber: r?.roomNumber || '', type: b.type || 'Standard', status: b.status || 'Available', patientId: null }]
        audit(n, 'CREATE', `Bed ${b.label.trim()}`)
      })
      return id
    },
    updateBed(id, patch) {
      const lbl = String(patch.label || '').trim().toLowerCase()
      if (db.beds.some((x) => x.id !== id && String(x.label || '').trim().toLowerCase() === lbl)) {
        throw new Error('Another bed already uses this bed number.')
      }
      update((n) => {
        const w = n.wards.find((x) => x.id === patch.wardId)
        const r = n.rooms.find((x) => x.id === patch.roomId)
        n.beds = n.beds.map((x) => (x.id === id ? { ...x, ...patch, label: patch.label.trim(), bedNumber: patch.label.trim(), ward: w?.name || x.ward, roomNumber: r?.roomNumber || '' } : x))
        audit(n, 'UPDATE', `Bed ${id}`)
      })
    },
    deleteBed(id) {
      const cur = db.beds.find((b) => b.id === id)
      if (cur?.status === 'Occupied') throw new Error('Cannot delete an occupied bed. Discharge or transfer the patient first.')
      update((n) => {
        n.beds = n.beds.filter((b) => b.id !== id)
        audit(n, 'DELETE', `Bed ${id}`)
      })
    },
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
    async addDoctor(d) {
      const emp = String(d.employeeId || '').trim().toLowerCase()
      const mail = String(d.email || '').trim().toLowerCase()
      const ph = String(d.phone || '').replace(/\s/g, '')
      const dup = db.doctors.find((x) => (emp && String(x.employeeId || '').trim().toLowerCase() === emp) || (mail && String(x.email || '').trim().toLowerCase() === mail) || (ph && String(x.phone || '').replace(/\s/g, '') === ph))
      if (dup) throw new Error('A doctor with this Employee ID, email, or mobile number already exists.')
      const apiRes = await tryApi(() => doctorApi.create(d))
      let id
      update((n) => {
        const nextNum = n.doctors.reduce((m, x) => Math.max(m, Number(String(x.id).replace(/\D/g, '')) || 0), 0) + 1
        id = apiRes?.id || `D${String(nextNum).padStart(3, '0')}`
        const status = d.status || 'Active'
        n.doctors = [{ ...d, id, status, onDuty: status === 'Active' }, ...n.doctors]
        audit(n, 'CREATE', `Doctor ${id} (${d.name})`)
      })
      return id
    },
    async updateDoctor(id, patch) {
      const emp = String(patch.employeeId || '').trim().toLowerCase()
      const mail = String(patch.email || '').trim().toLowerCase()
      const ph = String(patch.phone || '').replace(/\s/g, '')
      const dup = db.doctors.find((x) => x.id !== id && ((emp && String(x.employeeId || '').trim().toLowerCase() === emp) || (mail && String(x.email || '').trim().toLowerCase() === mail) || (ph && String(x.phone || '').replace(/\s/g, '') === ph)))
      if (dup) throw new Error('Another doctor already uses this Employee ID, email, or mobile number.')
      await tryApi(() => doctorApi.update(id, patch))
      update((n) => {
        n.doctors = n.doctors.map((x) => {
          if (x.id !== id) return x
          const status = patch.status ?? x.status ?? 'Active'
          return { ...x, ...patch, status, onDuty: status === 'Active' }
        })
        audit(n, 'UPDATE', `Doctor ${id}`)
      })
    },
    async toggleDoctorStatus(id) {
      const cur = db.doctors.find((x) => x.id === id)
      if (!cur) return
      const nextStatus = cur.status === 'Inactive' ? 'Active' : 'Inactive'
      await tryApi(() => doctorApi.update(id, { status: nextStatus }))
      update((n) => {
        n.doctors = n.doctors.map((x) => (x.id === id ? { ...x, status: nextStatus, onDuty: nextStatus === 'Active' } : x))
        audit(n, 'UPDATE', `Doctor ${id} marked ${nextStatus}`)
      })
      return nextStatus
    },
    markAllRead() { update((n) => { n.notifications = n.notifications.map((x) => ({ ...x, read: true })) }) },
  }

  return <Ctx.Provider value={{ user, login, logout, db, actions, toast, toasts, ...demo, doctors: db.doctors, wards: db.wards, rooms: db.rooms }}>{children}</Ctx.Provider>
}
