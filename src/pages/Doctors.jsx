import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useStore } from '../store/store'
import { PageHeader, Card, Table, Badge, Select, Input, Field, Modal, Confirm, useAction, useForm, inr, Empty, Tabs, DemoNote } from '../components/ui'
import { isApiConfigured, withFallback } from '../api/client'
import { doctorApi } from '../api/services'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const dayName = (date) => DAYS[(new Date(date).getDay() + 6) % 7]
const initials = (n = '') => n.replace(/^Dr\.?\s+/i, '').trim().split(/\s+/).map((x) => x[0] || '').slice(0, 2).join('').toUpperCase() || 'DR'
const toMins = (t) => { const [h, m] = String(t || '').split(':').map(Number); return isNaN(h) || isNaN(m) ? -1 : h * 60 + m }

// Free/booked slots for a doctor on a date, honouring status, schedule and leave.
export function useSlots(doctorId, date) {
  const { doctors, db, slotsFor } = useStore(); const d = doctors.find((x) => x.id === doctorId)
  const [apiSlots, setApiSlots] = useState(null)
  useEffect(() => { setApiSlots(null); if (doctorId && date) withFallback(() => doctorApi.availability(doctorId, date), null).then((r) => r.source === 'api' && setApiSlots(r.data)) }, [doctorId, date])
  if (!d || !date) return { slots: [], reason: 'Select a doctor and date' }
  if (d.status === 'Inactive') return { slots: [], reason: 'Doctor is currently inactive' }
  const leave = db.doctorLeaves.find((l) => l.doctorId === doctorId && l.date === date)
  if (leave) return { slots: [], reason: `On leave: ${leave.reason}` }
  if (!d.days?.includes(dayName(date))) return { slots: [], reason: `No OPD on ${dayName(date)} (OPD days: ${(d.days || []).join(', ')})` }
  const booked = db.appointments.filter((a) => a.doctorId === doctorId && a.date === date && a.status !== 'Cancelled').map((a) => a.slot)
  if (apiSlots) return { slots: apiSlots.map((s) => ({ time: s.time || s, free: s.free ?? true })) }
  return { slots: slotsFor(d).map((t) => ({ time: t, free: !booked.includes(t) })) }
}

export function DoctorForm({ open, onClose, doctor }) {
  const { departments, actions, slotsFor } = useStore()
  const [run, busy] = useAction()
  const [apiErr, setApiErr] = useState('')
  const api = isApiConfigured()

  const init = doctor
    ? {
        name: doctor.name || '',
        employeeId: doctor.employeeId || '',
        gender: doctor.gender || '',
        phone: doctor.phone || '',
        email: doctor.email || '',
        specialization: doctor.specialization || '',
        qual: doctor.qual || '',
        exp: doctor.exp ?? '',
        dept: doctor.dept || '',
        fee: doctor.fee ?? '',
        days: Array.isArray(doctor.days) ? doctor.days : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        start: doctor.start || '09:00',
        end: doctor.end || '17:00',
        slot: String(doctor.slot || 15),
        status: doctor.status || (doctor.onDuty === false ? 'Inactive' : 'Active'),
        reg: doctor.reg || '',
      }
    : {
        name: '', employeeId: '', gender: '', phone: '', email: '',
        specialization: '', qual: '', exp: '', dept: '', fee: '',
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], start: '09:00', end: '17:00', slot: '15', status: 'Active', reg: '',
      }

  const f = useForm(init, (v) => {
    const e = {}
    if (!v.name?.trim()) e.name = 'Doctor name is required'
    if (!v.employeeId?.trim()) e.employeeId = 'Employee ID is required'
    if (!v.gender) e.gender = 'Select gender'
    if (!/^\d{10}$/.test(String(v.phone || '').replace(/\s/g, ''))) e.phone = 'Enter a valid 10-digit mobile number'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v.email || '').trim())) e.email = 'Enter a valid email address'
    if (!v.specialization?.trim()) e.specialization = 'Specialization is required'
    if (!v.qual?.trim()) e.qual = 'Qualification is required'
    if (v.exp === '' || Number(v.exp) < 0 || Number(v.exp) > 80 || isNaN(Number(v.exp))) e.exp = 'Enter valid years of experience'
    if (!v.dept) e.dept = 'Select a department'
    if (v.fee === '' || Number(v.fee) < 0 || isNaN(Number(v.fee))) e.fee = 'Enter a valid consultation fee'
    if (!v.days?.length) e.days = 'Select at least one working day'
    if (!v.start || !v.end || toMins(v.end) <= toMins(v.start)) e.slots = 'End time must be after start time'
    return e
  })

  const toggleDay = (d) => {
    const cur = f.values.days || []
    f.setValues((v) => ({ ...v, days: cur.includes(d) ? cur.filter((x) => x !== d) : DAYS.filter((x) => x === d || cur.includes(x)) }))
  }

  const previewSlots = toMins(f.values.end) > toMins(f.values.start) ? slotsFor({ start: f.values.start, end: f.values.end, slot: Number(f.values.slot) || 15 }) : []

  const save = async () => {
    setApiErr('')
    if (!f.check()) return
    const payload = {
      name: f.values.name.trim(),
      employeeId: f.values.employeeId.trim(),
      gender: f.values.gender,
      phone: String(f.values.phone).replace(/\s/g, ''),
      email: f.values.email.trim(),
      specialization: f.values.specialization.trim(),
      qual: f.values.qual.trim(),
      exp: Number(f.values.exp),
      dept: f.values.dept,
      fee: Number(f.values.fee),
      days: f.values.days,
      start: f.values.start,
      end: f.values.end,
      slot: Number(f.values.slot) || 15,
      status: f.values.status,
      reg: f.values.reg.trim(),
    }
    try {
      if (doctor) {
        await run(() => actions.updateDoctor(doctor.id, payload), api ? 'Doctor updated' : 'Doctor updated locally (demo mode — no backend connected)')
      } else {
        await run(() => actions.addDoctor(payload), api ? 'Doctor registered' : 'Doctor saved locally (demo mode — no backend connected)')
      }
      onClose()
    } catch (err) {
      setApiErr(err.message || 'Could not save doctor.')
    }
  }

  return (
    <Modal open={open} onClose={onClose} wide title={doctor ? `Edit Doctor · ${doctor.name}` : 'Add New Doctor'} footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : doctor ? 'Update Doctor' : 'Save Doctor'}</button></>}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Doctor Name *" error={f.errors.name} className="sm:col-span-2"><Input placeholder="e.g. Dr. Priya Sharma" {...f.bind('name')} /></Field>
        <Field label="Employee ID *" error={f.errors.employeeId}><Input placeholder="e.g. EMP-D001" {...f.bind('employeeId')} /></Field>
        <Field label="Gender *" error={f.errors.gender}><Select placeholder="Select gender" options={['Male', 'Female', 'Other']} {...f.bind('gender')} /></Field>
        <Field label="Mobile Number *" error={f.errors.phone}><Input inputMode="numeric" placeholder="10-digit mobile" {...f.bind('phone')} /></Field>
        <Field label="Email *" error={f.errors.email}><Input type="email" placeholder="doctor@hospital.com" {...f.bind('email')} /></Field>
        <Field label="Specialization *" error={f.errors.specialization}><Input placeholder="e.g. Cardiologist" {...f.bind('specialization')} /></Field>
        <Field label="Qualification *" error={f.errors.qual}><Input placeholder="e.g. MBBS, MD" {...f.bind('qual')} /></Field>
        <Field label="Experience (years) *" error={f.errors.exp}><Input type="number" min="0" max="80" placeholder="e.g. 8" {...f.bind('exp')} /></Field>
        <Field label="Department *" error={f.errors.dept}><Select placeholder="Select department" options={departments} {...f.bind('dept')} /></Field>
        <Field label="Consultation Fee (₹) *" error={f.errors.fee}><Input type="number" min="0" placeholder="e.g. 500" {...f.bind('fee')} /></Field>
        <Field label="Doctor Status *"><Select options={['Active', 'Inactive']} {...f.bind('status')} /></Field>
        <Field label="Registration No. (optional)"><Input placeholder="e.g. APMC-48211" {...f.bind('reg')} /></Field>

        <div className="sm:col-span-3">
          <span className="label">Availability & Working Days *</span>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((day) => {
              const active = (f.values.days || []).includes(day)
              return (
                <button key={day} type="button" aria-pressed={active} onClick={() => toggleDay(day)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ring-1 transition ${active ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-stone-600 ring-stone-200 hover:bg-brand-50'}`}>
                  {day}
                </button>
              )
            })}
          </div>
          {f.errors.days && <span className="mt-1 block text-xs text-red-600">{f.errors.days}</span>}
        </div>

        <div className="sm:col-span-3">
          <span className="label">Consultation Time Slots *</span>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Start Time"><Input type="time" {...f.bind('start')} /></Field>
            <Field label="End Time"><Input type="time" {...f.bind('end')} /></Field>
            <Field label="Slot Duration"><Select options={[{ value: '10', label: '10 mins' }, { value: '15', label: '15 mins' }, { value: '20', label: '20 mins' }, { value: '30', label: '30 mins' }, { value: '45', label: '45 mins' }, { value: '60', label: '60 mins' }]} {...f.bind('slot')} /></Field>
          </div>
          {f.errors.slots && <span className="mt-1 block text-xs text-red-600">{f.errors.slots}</span>}
          {previewSlots.length > 0 && <p className="mt-1.5 text-xs text-stone-500">{previewSlots.length} consultation slots generated per working day ({previewSlots[0]} – {previewSlots[previewSlots.length - 1]}).</p>}
        </div>
      </div>

      {apiErr && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{apiErr}</p>}
      {!api && <p className="mt-3 text-xs text-amber-700">Demo mode: no backend API is configured. Records are stored in browser memory for this session.</p>}
    </Modal>
  )
}

export default function Doctors() {
  const { doctors, departments, user, actions } = useStore()
  const nav = useNavigate()
  const [run] = useAction()
  const [dept, setDept] = useState('')
  const [q, setQ] = useState('')
  const [form, setForm] = useState({ open: false, doctor: null })
  const [toggleTarget, setToggleTarget] = useState(null)

  const canManage = ['super_admin', 'hospital_admin'].includes(user.role)
  const rows = doctors.filter((d) => (!dept || d.dept === dept) && (!q || `${d.name} ${d.employeeId || ''} ${d.specialization || ''} ${d.qual || ''}`.toLowerCase().includes(q.toLowerCase())))

  return (
    <>
      <PageHeader
        title="Doctor Management"
        subtitle="Directory, schedules and availability"
        actions={canManage && <button className="btn-primary" onClick={() => setForm({ open: true, doctor: null })}>+ Add New Doctor</button>}
      />
      {!isApiConfigured() && <DemoNote>Demo mode: changes are saved locally in memory until a backend API is connected.</DemoNote>}
      <Card>
        <div className="mb-3 grid gap-2 sm:grid-cols-3">
          <input className="input sm:col-span-2" aria-label="Search doctors" placeholder="Search doctor by name, employee ID or specialization" value={q} onChange={(e) => setQ(e.target.value)} />
          <Select aria-label="Department" placeholder="All departments" options={departments} value={dept} onChange={(e) => setDept(e.target.value)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((d) => {
            const active = d.status !== 'Inactive'
            return (
              <div key={d.id} className="card flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-200 font-semibold text-brand-800">{initials(d.name)}</div>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-stone-900">{d.name}</div>
                        <div className="truncate text-xs text-stone-500">{d.dept}{d.specialization ? ` · ${d.specialization}` : ''}</div>
                        <div className="truncate text-xs text-stone-400">{d.qual}{d.employeeId ? ` · ID: ${d.employeeId}` : ''}</div>
                      </div>
                    </div>
                    <Badge color={active ? 'green' : 'gray'}>{active ? 'Active' : 'Inactive'}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600">
                    <span>{inr(d.fee)} fee</span>
                    <span>· {(d.days || []).join(', ') || 'No days'}</span>
                    <span>· {d.start}–{d.end} ({d.slot}m)</span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-brand-100 pt-3">
                  <button type="button" className="btn-outline btn-sm" onClick={() => nav(`/doctors/${d.id}`)}>View</button>
                  {canManage && <button type="button" className="btn-outline btn-sm" onClick={() => setForm({ open: true, doctor: d })}>Edit</button>}
                  {canManage && <button type="button" className={`btn-outline btn-sm ${active ? 'text-red-700' : 'text-emerald-700'}`} onClick={() => setToggleTarget(d)}>{active ? 'Deactivate' : 'Activate'}</button>}
                </div>
              </div>
            )
          })}
          {!rows.length && <div className="sm:col-span-2 xl:col-span-3"><Empty text={doctors.length ? 'No doctors match your filters.' : 'No doctors found.'} /></div>}
        </div>
      </Card>

      {form.open && <DoctorForm open doctor={form.doctor} onClose={() => setForm({ open: false, doctor: null })} />}
      <Confirm
        open={!!toggleTarget}
        danger={toggleTarget?.status !== 'Inactive'}
        title={`${toggleTarget?.status === 'Inactive' ? 'Activate' : 'Deactivate'} ${toggleTarget?.name}?`}
        message={toggleTarget?.status === 'Inactive' ? 'This doctor will become available for appointment booking again.' : 'Inactive doctors will not be available for new appointment bookings.'}
        confirmLabel={toggleTarget?.status === 'Inactive' ? 'Activate' : 'Deactivate'}
        onClose={() => setToggleTarget(null)}
        onConfirm={async () => {
          const msg = toggleTarget.status === 'Inactive'
            ? (isApiConfigured() ? 'Doctor activated' : 'Doctor activated locally (demo mode)')
            : (isApiConfigured() ? 'Doctor deactivated' : 'Doctor deactivated locally (demo mode)')
          await run(() => actions.toggleDoctorStatus(toggleTarget.id), msg)
          setToggleTarget(null)
        }}
      />
    </>
  )
}

export function DoctorProfile() {
  const { id } = useParams(); const { doctors, db, doctorPerformance, actions, user, TODAY } = useStore(); const [run] = useAction()
  const d = doctors.find((x) => x.id === id); const [tab, setTab] = useState('Profile'); const [date, setDate] = useState(TODAY); const [leave, setLeave] = useState(false); const [lv, setLv] = useState({ date: '', reason: '' })
  const [edit, setEdit] = useState(false)
  const { slots, reason } = useSlots(id, date)
  if (!d) return <Empty text="Doctor not found" />
  const perf = doctorPerformance.find((p) => p.doctorId === id)
  const history = db.appointments.filter((a) => a.doctorId === id && a.status === 'Completed')
  const isAdmin = ['super_admin', 'hospital_admin'].includes(user.role)
  const canManage = isAdmin || user.doctorId === id
  const active = d.status !== 'Inactive'
  return (
    <>
      <PageHeader
        title={d.name}
        subtitle={`${d.dept}${d.specialization ? ` · ${d.specialization}` : ''} · ${d.qual}`}
        actions={<>
          <Link className="btn-outline" to="/doctors">← Directory</Link>
          {isAdmin && <button className="btn-outline" onClick={() => setEdit(true)}>Edit</button>}
          {isAdmin && <button className={`btn-outline ${active ? 'text-red-700' : 'text-emerald-700'}`} onClick={() => run(() => actions.toggleDoctorStatus(d.id), isApiConfigured() ? `Doctor ${active ? 'deactivated' : 'activated'}` : `Doctor ${active ? 'deactivated' : 'activated'} locally (demo mode)`)}>{active ? 'Deactivate' : 'Activate'}</button>}
          {canManage && <button className="btn-primary" onClick={() => setLeave(true)}>Mark leave / unavailable</button>}
        </>}
      />
      <Tabs tabs={['Profile', 'Weekly schedule', 'Availability', 'Consultation history', 'Performance']} value={tab} onChange={setTab} />
      {tab === 'Profile' && <Card><dl className="grid gap-3 text-sm sm:grid-cols-3">
        {[
          ['Employee ID', d.employeeId || '—'],
          ['Status', <Badge key="st" color={active ? 'green' : 'gray'}>{active ? 'Active' : 'Inactive'}</Badge>],
          ['Gender', d.gender || '—'],
          ['Specialization', d.specialization || '—'],
          ['Department', d.dept],
          ['Qualifications', d.qual],
          ['Experience', `${d.exp} years`],
          ['Consultation fee', inr(d.fee)],
          ['Mobile', d.phone],
          ['Email', d.email || '—'],
          ['Registration no.', d.reg || '—'],
        ].map(([k, v]) => <div key={k}><dt className="text-xs text-stone-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}
      </dl></Card>}
      {tab === 'Weekly schedule' && <Card><div className="grid grid-cols-7 gap-1 text-center text-xs sm:text-sm">{DAYS.map((day) => <div key={day} className={`rounded-lg p-2 ${(d.days || []).includes(day) ? 'bg-brand-100 text-brand-900' : 'bg-stone-50 text-stone-400'}`}><div className="font-semibold">{day}</div>{(d.days || []).includes(day) ? <div>{d.start}–{d.end}</div> : <div>—</div>}</div>)}</div><p className="mt-3 text-sm text-stone-500">Slot duration: {d.slot} minutes.</p>
        <h3 className="mt-4 font-semibold">Leave / unavailable dates</h3><Table rowKey="date" rows={db.doctorLeaves.filter((l) => l.doctorId === id)} columns={[{ label: 'Date', key: 'date' }, { label: 'Reason', key: 'reason' }]} empty="No leave marked" /></Card>}
      {tab === 'Availability' && <Card><Field label="Date" className="mb-3 max-w-xs"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>{reason ? <Empty text={reason} /> : <div className="flex flex-wrap gap-2">{slots.map((s) => <span key={s.time} className={`rounded-lg px-3 py-1.5 text-sm ring-1 ${s.free ? 'bg-emerald-50 ring-emerald-200' : 'bg-stone-100 text-stone-400 line-through ring-stone-200'}`}>{s.time}</span>)}</div>}<p className="mt-2 text-xs text-stone-500">Green = free, struck = booked.</p></Card>}
      {tab === 'Consultation history' && <Card><Table rows={history} columns={[{ label: 'Date', key: 'date' }, { label: 'Patient', render: (r) => <Link className="underline" to={`/patients/${r.patientId}`}>{r.patientName}</Link> }, { label: 'Token', key: 'token' }, { label: 'Type', key: 'type' }]} empty="No completed consultations yet." /></Card>}
      {tab === 'Performance' && (perf ? <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{[['Patients seen (30d)', perf.patients], ['Revenue (30d)', inr(perf.revenue)], ['Avg consult time', `${perf.avgMins} min`], ['Follow-up rate', `${perf.followUp}%`], ['Patient rating', `${perf.rating} / 5`]].map(([k, v]) => <div key={k} className="card p-4"><div className="text-xs text-stone-500">{k}</div><div className="text-lg font-semibold text-brand-900">{v}</div></div>)}</div> : <Card><Empty text="No performance data yet." /></Card>)}
      <Modal open={leave} title="Mark leave / unavailable" onClose={() => setLeave(false)} footer={<button className="btn-primary" disabled={!lv.date} onClick={async () => { await run(async () => actions.addDoctorLeave({ doctorId: id, ...lv }), 'Leave saved — bookings blocked for that date'); setLeave(false) }}>Save</button>}>
        <div className="grid gap-3"><Field label="Date"><Input type="date" value={lv.date} onChange={(e) => setLv({ ...lv, date: e.target.value })} /></Field><Field label="Reason"><Input value={lv.reason} onChange={(e) => setLv({ ...lv, reason: e.target.value })} /></Field></div>
      </Modal>
      {edit && <DoctorForm open doctor={d} onClose={() => setEdit(false)} />}
    </>
  )
}
