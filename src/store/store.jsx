import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import * as demo from '../data/demo'
import { isApiConfigured, setTokens, getTokens } from '../api/client'
import {
  authApi, bootstrapApi, appointmentApi, opdApi, ipdApi, labApi,
  pharmacyApi, billingApi, patientApi, doctorApi, hrApi, notificationApi, settingsApi,
} from '../api/services'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)
const clone = (x) => JSON.parse(JSON.stringify(x))
const now = () => new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })

const emptyDb = () => ({
  patients: [], visits: [], documents: [], appointments: [],
  admissions: [], beds: [], labOrders: [], medicines: [],
  purchaseOrders: [], prescriptions: [], invoices: [],
  adjustments: [], leaveRequests: [], attendance: [],
  notifications: [], auditLogs: [], doctorLeaves: [],
  services: [], sales: [], stockAdjustments: [], claims: [],
})

const demoDb = () => ({
  patients: clone(demo.patients), visits: clone(demo.visits), documents: clone(demo.documents), appointments: clone(demo.appointments),
  admissions: clone(demo.admissions), beds: clone(demo.beds), labOrders: clone(demo.labOrders), medicines: clone(demo.medicines),
  purchaseOrders: clone(demo.purchaseOrders), prescriptions: clone(demo.prescriptions), invoices: clone(demo.invoices),
  adjustments: clone(demo.adjustments), leaveRequests: clone(demo.leaveRequests), attendance: clone(demo.attendance),
  notifications: clone(demo.notifications), auditLogs: clone(demo.auditLogs), doctorLeaves: clone(demo.doctorLeaves),
  services: clone(demo.services), sales: [], stockAdjustments: [], claims: [],
})

const demoMeta = () => ({
  today: demo.TODAY,
  doctors: clone(demo.doctors),
  wards: clone(demo.wards),
  rooms: clone(demo.rooms),
  labTests: clone(demo.labTests),
  suppliers: clone(demo.suppliers),
  employees: clone(demo.employees),
  roster: clone(demo.roster),
  hospitalProfile: clone(demo.hospitalProfile),
})

export function StoreProvider({ children }) {
  const apiMode = isApiConfigured()
  const [user, setUser] = useState(() => {
    try {
      const u = JSON.parse(sessionStorage.getItem('hms_user') || localStorage.getItem('hms_user') || 'null')
      if (apiMode && u && !getTokens()?.access) return null
      return u
    } catch {
      return null
    }
  })
  const [db, setDb] = useState(() => (apiMode ? emptyDb() : demoDb()))
  const [meta, setMeta] = useState(() => demoMeta())
  const [ready, setReady] = useState(() => !apiMode || !user)
  const [toasts, setToasts] = useState([])
  const toast = useCallback((msg, type = 'success') => {
    const id = Math.random()
    setToasts((t) => [...t, { id, msg, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
  }, [])

  const applyBootstrap = useCallback((data) => {
    setDb({
      patients: data.patients || [],
      visits: data.visits || [],
      documents: data.documents || [],
      appointments: data.appointments || [],
      admissions: data.admissions || [],
      beds: data.beds || [],
      labOrders: data.labOrders || [],
      medicines: data.medicines || [],
      purchaseOrders: data.purchaseOrders || [],
      prescriptions: data.prescriptions || [],
      invoices: data.invoices || [],
      adjustments: data.adjustments || [],
      leaveRequests: data.leaveRequests || [],
      attendance: data.attendance || [],
      notifications: data.notifications || [],
      auditLogs: data.auditLogs || [],
      doctorLeaves: data.doctorLeaves || [],
      services: data.services || [],
      sales: data.sales || [],
      stockAdjustments: data.stockAdjustments || [],
      claims: [],
    })
    setMeta((prev) => ({
      today: data.today || prev.today,
      doctors: data.doctors || prev.doctors,
      wards: data.wards || prev.wards,
      rooms: data.rooms || prev.rooms,
      labTests: data.labTests || prev.labTests,
      suppliers: data.suppliers || prev.suppliers,
      employees: data.employees || prev.employees,
      roster: data.roster || prev.roster,
      hospitalProfile: data.hospitalProfile || prev.hospitalProfile,
    }))
    if (data.user) setUser(data.user)
  }, [])

  const syncBootstrap = useCallback(async () => {
    if (!apiMode) return null
    const data = await bootstrapApi.get()
    applyBootstrap(data)
    return data
  }, [apiMode, applyBootstrap])

  const saveUser = (u, remember) => {
    try {
      sessionStorage.setItem('hms_user', JSON.stringify(u))
      if (remember) localStorage.setItem('hms_user', JSON.stringify(u))
      else localStorage.removeItem('hms_user')
    } catch {}
  }

  const logout = useCallback(() => {
    setTokens(null)
    try {
      sessionStorage.removeItem('hms_user')
      localStorage.removeItem('hms_user')
    } catch {}
    setUser(null)
    setDb(apiMode ? emptyDb() : demoDb())
    setMeta(demoMeta())
    setReady(true)
  }, [apiMode])

  useEffect(() => {
    if (!apiMode || !user || !getTokens()?.access) {
      setReady(true)
      return
    }
    let cancelled = false
    setReady(false)
    syncBootstrap()
      .catch((err) => {
        console.warn('[HMS] Bootstrap failed:', err.message)
        if (err.status === 401 && !cancelled) logout()
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => { cancelled = true }
  }, [apiMode])

  const update = (fn) => setDb((d) => { const n = { ...d }; fn(n); return n })
  const audit = (n, action, entity) => { n.auditLogs = [{ at: `${meta.today} ${now()}`, user: user?.name || 'System', role: demo.ROLES[user?.role] || '', action, entity, ip: 'demo' }, ...n.auditLogs] }
  const notify = (n, channel, to, text) => { n.notifications = [{ id: Date.now() + Math.random(), channel, to, text, at: `${meta.today} ${now()}`, status: channel === 'System' ? 'Shown' : 'Queued (demo – not sent)' }, ...n.notifications] }

  const login = async ({ role, username, password, remember }) => {
    if (apiMode) {
      const t = await authApi.login(username, password)
      setTokens({ access: t.access, refresh: t.refresh }, remember)
      const u = { name: t.user?.name || username, role: t.user?.role || role, ...t.user }
      setUser(u)
      saveUser(u, remember)
      await syncBootstrap()
      setReady(true)
      return u
    }
    const u = { ...demo.demoUsers[role], demo: true }
    setUser(u)
    saveUser(u, remember)
    setReady(true)
    return u
  }

  const actions = {
    async registerPatient(p, emergency = false) {
      if (apiMode) {
        const created = await patientApi.create({ ...p, emergency })
        await syncBootstrap()
        return created.id
      }
      let id
      update((n) => { id = `HMS-2026-${String(101 + n.patients.length).padStart(6, '0')}`; n.patients = [{ allergies: [], chronic: [], surgeries: [], medications: [], family: '', status: 'Active', registeredOn: meta.today, ...p, id, emergency }, ...n.patients]; audit(n, 'CREATE', `Patient ${id}${emergency ? ' (emergency)' : ''}`) })
      return id
    },
    async updatePatient(id, p) {
      if (apiMode) {
        await patientApi.update(id, p)
        await syncBootstrap()
        return
      }
      update((n) => { n.patients = n.patients.map((x) => (x.id === id ? { ...x, ...p, emergency: false } : x)); audit(n, 'UPDATE', `Patient ${id}`) })
    },
    async addDocument(patientId, name) {
      if (apiMode) {
        await patientApi.addDocument(patientId, name)
        await syncBootstrap()
        return
      }
      update((n) => { n.documents = [{ patientId, name, date: meta.today }, ...n.documents] })
    },
    async bookAppointment(a) {
      if (apiMode) {
        const created = await appointmentApi.book(a)
        await syncBootstrap()
        return created
      }
      let created
      update((n) => {
        const same = n.appointments.filter((x) => x.doctorId === a.doctorId && x.date === a.date)
        const token = `${a.doctorId.slice(-1)}${String(same.length + 1).padStart(2, '0')}`
        created = { ...a, id: `A${2001 + n.appointments.length}`, token, status: 'Booked', notify: 'Confirmation SMS/email queued (demo – not sent)', history: [{ at: `${meta.today} ${now()}`, event: `Booked (${a.type})` }] }
        n.appointments = [...n.appointments, created]; notify(n, 'SMS', a.patientName, `Appointment ${a.date} ${a.slot} with ${a.doctorName}, token ${token}`); audit(n, 'CREATE', `Appointment ${created.id}`)
      })
      return created
    },
    async cancelAppointment(id, reason) {
      if (apiMode) {
        await appointmentApi.cancel(id, reason)
        await syncBootstrap()
        return
      }
      update((n) => { n.appointments = n.appointments.map((a) => (a.id === id ? { ...a, status: 'Cancelled', notify: 'Cancellation SMS queued (demo – not sent)', history: [...a.history, { at: `${meta.today} ${now()}`, event: `Cancelled: ${reason}` }] } : a)); audit(n, 'CANCEL', `Appointment ${id}`) })
    },
    async rescheduleAppointment(id, date, slot, reason) {
      if (apiMode) {
        await appointmentApi.reschedule(id, { date, slot, reason })
        await syncBootstrap()
        return
      }
      update((n) => { n.appointments = n.appointments.map((a) => (a.id === id ? { ...a, date, slot, status: 'Booked', notify: 'Reschedule SMS queued (demo – not sent)', history: [...a.history, { at: `${meta.today} ${now()}`, event: `Rescheduled to ${date} ${slot}: ${reason}` }] } : a)); audit(n, 'UPDATE', `Appointment ${id} rescheduled`) })
    },
    async setAppointmentStatus(id, status) {
      if (apiMode) {
        await appointmentApi.setStatus(id, status)
        await syncBootstrap()
        return
      }
      update((n) => { n.appointments = n.appointments.map((a) => (a.id === id ? { ...a, status, history: [...a.history, { at: `${meta.today} ${now()}`, event: status }] } : a)) })
    },
    async saveConsultation(c) {
      if (apiMode) {
        await opdApi.saveConsultation(c)
        await syncBootstrap()
        return
      }
      update((n) => {
        const vid = `V${1001 + n.visits.length}`
        n.visits = [{ id: vid, patientId: c.patientId, date: meta.today, doctor: c.doctorName, type: 'OPD', diagnosis: c.diagnosis, notes: c.notes, vitals: c.vitals }, ...n.visits]
        if (c.prescription.items.length) n.prescriptions = [{ id: `RX${9001 + n.prescriptions.length}`, patientId: c.patientId, patientName: c.patientName, doctor: c.doctorName, date: meta.today, items: c.prescription.items, advice: c.prescription.advice, dispensed: false }, ...n.prescriptions]
        c.labTests.forEach((t, i) => { n.labOrders = [{ id: `L${5001 + n.labOrders.length + i}`, patientId: c.patientId, patientName: c.patientName, test: t, orderedBy: c.doctorName, source: 'OPD', date: meta.today, status: 'Pending', barcode: '', results: {}, approval: 'Pending' }, ...n.labOrders] })
        n.invoices = [{ id: `INV-26-${1001 + n.invoices.length}`, patientId: c.patientId, patientName: c.patientName, date: meta.today, type: 'OPD', ref: vid, items: [{ desc: 'Consultation fee', qty: 1, rate: c.fee, gst: 0 }], deposit: 0, payments: [], discount: 0, insurance: null }, ...n.invoices]
        if (c.appointmentId) n.appointments = n.appointments.map((a) => (a.id === c.appointmentId ? { ...a, status: 'Completed' } : a))
        audit(n, 'CREATE', `OPD visit ${vid}`)
      })
      if (c.followUp) await actions.bookAppointment({ patientId: c.patientId, patientName: c.patientName, doctorId: c.doctorId, doctorName: c.doctorName, dept: c.dept, date: c.followUp, slot: c.followUpSlot, type: 'Follow-up' })
    },
    async admit(a) {
      if (apiMode) {
        await ipdApi.admit(a)
        await syncBootstrap()
        return
      }
      update((n) => {
        const id = `IP${3001 + n.admissions.length}`; const bed = n.beds.find((b) => b.id === a.bedId)
        n.admissions = [{ ...a, id, status: 'Admitted', admittedOn: meta.today, transfers: [{ at: meta.today, from: '—', to: bed.label, by: user?.name }], notes: [] }, ...n.admissions]
        n.beds = n.beds.map((b) => (b.id === a.bedId ? { ...b, status: 'Occupied', patientId: a.patientId } : b))
        n.patients = n.patients.map((p) => (p.id === a.patientId ? { ...p, status: 'Admitted' } : p)); audit(n, 'CREATE', `Admission ${id}`)
      })
    },
    async transfer(admissionId, toBedId) {
      if (apiMode) {
        await ipdApi.transfer(admissionId, toBedId)
        await syncBootstrap()
        return
      }
      update((n) => {
        const ad = n.admissions.find((x) => x.id === admissionId); const from = n.beds.find((b) => b.id === ad.bedId); const to = n.beds.find((b) => b.id === toBedId)
        n.beds = n.beds.map((b) => (b.id === from.id ? { ...b, status: 'Cleaning', patientId: null } : b.id === to.id ? { ...b, status: 'Occupied', patientId: ad.patientId } : b))
        n.admissions = n.admissions.map((x) => (x.id === admissionId ? { ...x, bedId: toBedId, transfers: [...x.transfers, { at: meta.today, from: from.label, to: to.label, by: user?.name }] } : x)); audit(n, 'UPDATE', `Transfer ${admissionId} → ${to.label}`)
      })
    },
    async addTreatmentNote(admissionId, note) {
      if (apiMode) {
        await ipdApi.addNote(admissionId, note)
        await syncBootstrap()
        return
      }
      update((n) => { n.admissions = n.admissions.map((x) => (x.id === admissionId ? { ...x, notes: [...x.notes, { ...note, at: `${meta.today} ${now()}`, by: user?.name }] } : x)) })
    },
    async discharge(admissionId, summary) {
      if (apiMode) {
        await ipdApi.discharge(admissionId, summary)
        await syncBootstrap()
        return
      }
      update((n) => {
        const ad = n.admissions.find((x) => x.id === admissionId)
        n.admissions = n.admissions.map((x) => (x.id === admissionId ? { ...x, status: 'Discharged', dischargedOn: meta.today, summary } : x))
        n.beds = n.beds.map((b) => (b.id === ad.bedId ? { ...b, status: 'Cleaning', patientId: null } : b))
        n.patients = n.patients.map((p) => (p.id === ad.patientId ? { ...p, status: 'Active' } : p)); audit(n, 'UPDATE', `Discharge ${admissionId}`)
      })
    },
    async setBedStatus(bedId, status) {
      if (apiMode) {
        await ipdApi.setBedStatus(bedId, status)
        await syncBootstrap()
        return
      }
      update((n) => { n.beds = n.beds.map((b) => (b.id === bedId ? { ...b, status } : b)) })
    },
    async createLabOrder(o) {
      if (apiMode) {
        await labApi.createOrder(o)
        await syncBootstrap()
        return
      }
      update((n) => { n.labOrders = [{ ...o, id: `L${5001 + n.labOrders.length}`, date: meta.today, status: 'Pending', barcode: '', results: {}, approval: 'Pending' }, ...n.labOrders]; audit(n, 'CREATE', 'Lab order') })
    },
    async advanceLab(id, patch) {
      if (apiMode) {
        await labApi.updateOrder(id, patch)
        await syncBootstrap()
        return
      }
      update((n) => { n.labOrders = n.labOrders.map((o) => (o.id === id ? { ...o, ...patch } : o)); audit(n, 'UPDATE', `Lab order ${id}: ${patch.status || 'results'}`) })
    },
    async approveLab(id) {
      if (apiMode) {
        await labApi.approve(id)
        await syncBootstrap()
        return
      }
      update((n) => { const o = n.labOrders.find((x) => x.id === id); n.labOrders = n.labOrders.map((x) => (x.id === id ? { ...x, approval: 'Approved', approvedBy: user?.name } : x)); notify(n, 'SMS', o.patientName, `Your ${o.test} report is ready`); audit(n, 'APPROVE', `Lab report ${id}`) })
    },
    async dispense(rxId, lines, patient) {
      if (apiMode) {
        await pharmacyApi.sale({ prescription: rxId, lines, patient })
        await syncBootstrap()
        return
      }
      update((n) => {
        lines.forEach((l) => { n.medicines = n.medicines.map((m) => (m.id === l.medicineId ? { ...m, batches: m.batches.map((b) => (b.batch === l.batch ? { ...b, qty: b.qty - l.qty } : b)) } : m)) })
        if (rxId) n.prescriptions = n.prescriptions.map((r) => (r.id === rxId ? { ...r, dispensed: true } : r))
        const id = `PH-${4001 + n.sales.length}`; n.sales = [{ id, patient, date: meta.today, lines }, ...n.sales]; audit(n, 'CREATE', `Pharmacy sale ${id}`)
      })
    },
    async receivePO(poId) {
      if (apiMode) {
        await pharmacyApi.receivePO(poId)
        await syncBootstrap()
        return
      }
      update((n) => { const po = n.purchaseOrders.find((p) => p.id === poId); po.items.forEach((it, i) => { n.medicines = n.medicines.map((m) => (m.id === it.medicineId ? { ...m, batches: [...m.batches, { batch: `GRN${poId.slice(-4)}${i}`, expiry: `${new Date().getFullYear() + 2}-06-30`, qty: it.qty, mrp: +(it.rate * 1.35).toFixed(2) }] } : m)) }); n.purchaseOrders = n.purchaseOrders.map((p) => (p.id === poId ? { ...p, status: 'Received' } : p)); audit(n, 'UPDATE', `Goods receipt ${poId}`) })
    },
    async createPO(po) {
      if (apiMode) {
        await pharmacyApi.createPO(po)
        await syncBootstrap()
        return
      }
      update((n) => { n.purchaseOrders = [{ ...po, id: `PO-${7001 + n.purchaseOrders.length}`, date: meta.today, status: 'Ordered' }, ...n.purchaseOrders] })
    },
    async adjustStock(medicineId, batch, delta, reason) {
      if (apiMode) {
        await pharmacyApi.adjustStock({ medicineId, batch, delta, reason })
        await syncBootstrap()
        return
      }
      update((n) => { n.medicines = n.medicines.map((m) => (m.id === medicineId ? { ...m, batches: m.batches.map((b) => (b.batch === batch ? { ...b, qty: Math.max(0, b.qty + delta) } : b)) } : m)); n.stockAdjustments = [{ medicineId, batch, delta, reason, at: meta.today, by: user?.name }, ...n.stockAdjustments]; audit(n, 'UPDATE', `Stock adjustment ${batch} (${delta})`) })
    },
    async addMedicine(m) {
      if (apiMode) {
        await pharmacyApi.addMedicine(m)
        await syncBootstrap()
        return
      }
      update((n) => { n.medicines = [...n.medicines, { ...m, id: `M${String(n.medicines.length + 1).padStart(2, '0')}`, batches: [] }] })
    },
    async recordPayment(invoiceId, p) {
      if (apiMode) {
        await billingApi.recordPayment({ invoice: invoiceId, ...p })
        await syncBootstrap()
        return
      }
      update((n) => { n.invoices = n.invoices.map((i) => (i.id === invoiceId ? { ...i, payments: [...i.payments, { ...p, at: meta.today, ref: p.ref || `RCPT-DEMO-${Date.now() % 100000}` }] } : i)); audit(n, 'CREATE', `Payment on ${invoiceId} (demo record)`) })
    },
    async createInvoice(inv) {
      if (apiMode) {
        const created = await billingApi.createInvoice(inv)
        await syncBootstrap()
        return created.id
      }
      let id
      update((n) => { id = `INV-26-${1001 + n.invoices.length}`; n.invoices = [{ ...inv, id, date: meta.today, payments: [], discount: 0, deposit: inv.deposit || 0 }, ...n.invoices]; audit(n, 'CREATE', `Invoice ${id}`) })
      return id
    },
    async requestAdjustment(a) {
      if (apiMode) {
        await billingApi.requestAdjustment(a)
        await syncBootstrap()
        return
      }
      update((n) => { n.adjustments = [{ ...a, id: `ADJ-${String(n.adjustments.length + 1).padStart(2, '0')}`, requestedBy: user?.name, status: 'Pending approval' }, ...n.adjustments] })
    },
    async decideAdjustment(id, status) {
      if (apiMode) {
        await billingApi.decideAdjustment(id, status)
        await syncBootstrap()
        return
      }
      update((n) => { const a = n.adjustments.find((x) => x.id === id); n.adjustments = n.adjustments.map((x) => (x.id === id ? { ...x, status, decidedBy: user?.name } : x)); if (status === 'Approved' && a.type === 'Discount') n.invoices = n.invoices.map((i) => (i.id === a.invoiceId ? { ...i, discount: i.discount + a.amount } : i)); audit(n, status.toUpperCase(), `${a.type} ${id}`) })
    },
    async setClaimStatus(invoiceId, status) {
      if (apiMode) {
        await billingApi.setClaimStatus(invoiceId, status)
        await syncBootstrap()
        return
      }
      update((n) => { n.invoices = n.invoices.map((i) => (i.id === invoiceId && i.insurance ? { ...i, insurance: { ...i.insurance, status } } : i)) })
    },
    async addService(s) {
      if (apiMode) {
        await billingApi.addService(s)
        await syncBootstrap()
        return
      }
      update((n) => { n.services = [...n.services, s] })
    },
    async decideLeave(id, status) {
      if (apiMode) {
        await hrApi.decideLeave(id, status)
        await syncBootstrap()
        return
      }
      update((n) => { n.leaveRequests = n.leaveRequests.map((l) => (l.id === id ? { ...l, status } : l)); audit(n, status.toUpperCase(), `Leave ${id}`) })
    },
    async applyLeave(l) {
      if (apiMode) {
        await hrApi.applyLeave(l)
        await syncBootstrap()
        return
      }
      update((n) => { n.leaveRequests = [{ ...l, id: `LV-${n.leaveRequests.length + 1}`, status: 'Pending' }, ...n.leaveRequests] })
    },
    async markAttendance(employeeId, status) {
      if (apiMode) {
        await hrApi.markAttendance(employeeId, status)
        await syncBootstrap()
        return
      }
      update((n) => { n.attendance = n.attendance.map((a) => (a.employeeId === employeeId ? { ...a, status, inTime: status === 'Present' ? a.inTime || now() : '' } : a)) })
    },
    async addDoctorLeave(l) {
      if (apiMode) {
        await doctorApi.addLeave(l.doctorId, { date: l.date, reason: l.reason })
        await syncBootstrap()
        return
      }
      update((n) => { n.doctorLeaves = [...n.doctorLeaves, l]; audit(n, 'CREATE', `Doctor leave ${l.doctorId} ${l.date}`) })
    },
    async markAllRead() {
      if (apiMode) {
        await notificationApi.markAllRead()
        await syncBootstrap()
        return
      }
      update((n) => { n.notifications = n.notifications.map((x) => ({ ...x, read: true })) })
    },
    async updateHospitalProfile(profile) {
      if (apiMode) {
        await settingsApi.updateProfile(profile)
        await syncBootstrap()
        return
      }
      setMeta((m) => ({ ...m, hospitalProfile: profile }))
    },
  }

  return (
    <Ctx.Provider
      value={{
        ...demo,
        user,
        login,
        logout,
        db,
        ready,
        actions,
        toast,
        toasts,
        TODAY: meta.today,
        doctors: meta.doctors,
        wards: meta.wards,
        rooms: meta.rooms,
        labTests: meta.labTests,
        suppliers: meta.suppliers,
        employees: meta.employees,
        roster: meta.roster,
        hospitalProfile: meta.hospitalProfile,
        medicines: db.medicines,
        services: db.services,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
