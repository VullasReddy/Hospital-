import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useStore } from '../store/store'
import { PageHeader, Card, Table, Badge, Select, Input, Field, Modal, Confirm, Textarea, useAction, Tabs, Empty, DemoNote } from '../components/ui'
import { useSlots } from './Doctors'
import { withFallback } from '../api/client'
import { appointmentApi } from '../api/services'

export function BookingForm({ fixedPatient, defaultType = 'Walk-in', onDone }) {
  const { db, doctors, departments, actions, TODAY } = useStore(); const [sp] = useSearchParams(); const [run, busy] = useAction()
  const [v, setV] = useState({ patientId: fixedPatient || sp.get('patient') || '', dept: '', doctorId: '', date: TODAY, slot: '', type: defaultType })
  const { slots, reason } = useSlots(v.doctorId, v.date)
  const free = slots.filter((s) => s.free)
  useEffect(() => { if (v.type === 'Walk-in' && free.length && !v.slot) setV((x) => ({ ...x, slot: free[0].time })) }, [v.doctorId, v.date, free.length])
  const patient = db.patients.find((p) => p.id === v.patientId); const doc = doctors.find((d) => d.id === v.doctorId)
  const [done, setDone] = useState(null)
  const submit = async (e) => {
    e.preventDefault(); if (!patient || !doc || !v.slot) return
    const a = await run(() => actions.bookAppointment({ patientId: patient.id, patientName: patient.name, doctorId: doc.id, doctorName: doc.name, dept: doc.dept, date: v.date, slot: v.slot, type: v.type }), 'Appointment booked')
    setDone(a); setV((x) => ({ ...x, slot: '' })); onDone?.(a)
  }
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {!fixedPatient && <Field label="Patient *"><Select placeholder="Select patient" required options={db.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))} value={v.patientId} onChange={(e) => setV({ ...v, patientId: e.target.value })} /></Field>}
      {!fixedPatient && <Field label="Booking type"><Select options={['Walk-in', 'Online', 'Follow-up']} value={v.type} onChange={(e) => setV({ ...v, type: e.target.value, slot: '' })} /></Field>}
      <Field label="Department"><Select placeholder="All departments" options={departments} value={v.dept} onChange={(e) => setV({ ...v, dept: e.target.value, doctorId: '', slot: '' })} /></Field>
      <Field label="Doctor *"><Select required placeholder="Select doctor" options={doctors.filter((d) => d.status !== 'Inactive' && (!v.dept || d.dept === v.dept)).map((d) => ({ value: d.id, label: `${d.name} (${d.dept})` }))} value={v.doctorId} onChange={(e) => setV({ ...v, doctorId: e.target.value, slot: '' })} /></Field>
      <Field label="Date *"><Input type="date" min={TODAY} required value={v.date} onChange={(e) => setV({ ...v, date: e.target.value, slot: '' })} /></Field>
      <fieldset className="sm:col-span-2 lg:col-span-3"><legend className="label">Available slots *</legend>
        {reason ? <p className="text-sm text-stone-500">{reason}</p> : !free.length ? <p className="text-sm text-red-600">No free slots on this date.</p> : (
          <div className="flex flex-wrap gap-2">{slots.map((s) => <button type="button" key={s.time} disabled={!s.free} aria-pressed={v.slot === s.time} onClick={() => setV({ ...v, slot: s.time })} className={`rounded-lg px-3 py-1.5 text-sm ring-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${v.slot === s.time ? 'bg-brand-600 text-white ring-brand-600' : s.free ? 'bg-white ring-brand-200 hover:bg-brand-50' : 'cursor-not-allowed bg-stone-100 text-stone-400 line-through ring-stone-200'}`}>{s.time}</button>)}</div>
        )}
      </fieldset>
      <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-3"><button className="btn-primary" disabled={busy || !v.slot || !v.patientId || !v.doctorId}>{busy ? 'Booking…' : 'Confirm booking'}</button>{doc && <span className="text-sm text-stone-500">Fee: ₹{doc.fee}</span>}</div>
      {done && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 sm:col-span-2 lg:col-span-3">Booked <b>{done.id}</b> · {done.date} {done.slot} · Token <b>{done.token}</b>. {done.notify}</div>}
    </form>
  )
}

export function AppointmentActions({ a }) {
  const { actions, TODAY } = useStore(); const [run] = useAction()
  const [mode, setMode] = useState(null); const [reason, setReason] = useState(''); const [date, setDate] = useState(a.date); const [slot, setSlot] = useState('')
  const { slots, reason: why } = useSlots(mode === 'resched' ? a.doctorId : null, date)
  if (['Cancelled', 'Completed'].includes(a.status)) return <button className="btn-outline btn-sm" onClick={() => setMode('hist')}>History</button>
  return (
    <div className="flex flex-wrap gap-1">
      <button className="btn-outline btn-sm" onClick={() => setMode('resched')}>Reschedule</button>
      <button className="btn-outline btn-sm text-red-700" onClick={() => setMode('cancel')}>Cancel</button>
      <button className="btn-outline btn-sm" onClick={() => setMode('hist')}>History</button>
      <Confirm open={mode === 'cancel'} danger title={`Cancel ${a.id}?`} message={`${a.patientName} with ${a.doctorName} on ${a.date} ${a.slot}. The slot will be released.`} confirmLabel="Cancel appointment" onClose={() => setMode(null)} onConfirm={async () => { if (!reason.trim()) return; await run(() => actions.cancelAppointment(a.id, reason), 'Appointment cancelled'); setMode(null) }}>
        <Field label="Reason *" className="mt-3"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} /></Field>{!reason.trim() && <p className="mt-1 text-xs text-red-600">A reason is required.</p>}
      </Confirm>
      <Modal open={mode === 'resched'} title={`Reschedule ${a.id}`} onClose={() => setMode(null)} footer={<button className="btn-primary" disabled={!slot || !reason.trim()} onClick={async () => { await run(() => actions.rescheduleAppointment(a.id, date, slot, reason), 'Appointment rescheduled'); setMode(null) }}>Save</button>}>
        <div className="grid gap-3"><Field label="New date"><Input type="date" min={TODAY} value={date} onChange={(e) => { setDate(e.target.value); setSlot('') }} /></Field>
          <div>{why ? <p className="text-sm text-stone-500">{why}</p> : <div className="flex flex-wrap gap-2">{slots.filter((s) => s.free).map((s) => <button key={s.time} type="button" aria-pressed={slot === s.time} onClick={() => setSlot(s.time)} className={`rounded-lg px-3 py-1 text-sm ring-1 ${slot === s.time ? 'bg-brand-600 text-white' : 'ring-brand-200'}`}>{s.time}</button>)}</div>}</div>
          <Field label="Reason *"><Input value={reason} onChange={(e) => setReason(e.target.value)} /></Field></div>
      </Modal>
      <Modal open={mode === 'hist'} title={`History · ${a.id}`} onClose={() => setMode(null)}><ul className="space-y-2 text-sm">{a.history.map((h, i) => <li key={i}><span className="text-stone-500">{h.at}</span> — {h.event}</li>)}</ul><p className="mt-3 text-xs text-stone-500">Notification: {a.notify}</p></Modal>
    </div>
  )
}

export function QueueBoard({ doctorId }) {
  const { db, doctors, actions, TODAY } = useStore(); const [apiQ, setApiQ] = useState(null)
  useEffect(() => { withFallback(() => appointmentApi.queue(doctorId), null).then((r) => setApiQ(r.source === 'api' ? r.data : null)) }, [doctorId])
  const d = doctors.find((x) => x.id === doctorId)
  if (!d) return null
  const q = (apiQ || db.appointments.filter((a) => a.doctorId === doctorId && a.date === TODAY && a.status !== 'Cancelled')).sort((a, b) => a.token.localeCompare(b.token))
  const current = q.find((a) => a.status === 'In consultation'); const next = q.find((a) => ['Waiting', 'Booked'].includes(a.status))
  return (
    <Card title={`${d.name} · ${d.dept}`}>
      <div className="mb-3 grid grid-cols-2 gap-3 text-center"><div className="rounded-xl bg-brand-700 p-3 text-white"><div className="text-xs">Now serving</div><div className="text-3xl font-bold">{current?.token || '—'}</div></div><div className="rounded-xl bg-brand-100 p-3"><div className="text-xs">Next</div><div className="text-3xl font-bold text-brand-800">{next?.token || '—'}</div></div></div>
      <ul className="divide-y divide-brand-100 text-sm">{q.map((a) => <li key={a.id} className="flex items-center justify-between py-1.5"><span><b>{a.token}</b> · {a.patientName} <span className="text-stone-500">{a.slot}</span></span><span className="flex items-center gap-1"><Badge>{a.status}</Badge>{['Booked', 'Waiting'].includes(a.status) && <button className="btn-outline btn-sm" onClick={() => actions.setAppointmentStatus(a.id, a.status === 'Booked' ? 'Waiting' : 'In consultation')}>{a.status === 'Booked' ? 'Check in' : 'Call'}</button>}</span></li>)}</ul>
      {!q.length && <Empty text="No patients in queue." />}
    </Card>
  )
}

export default function Appointments() {
  const { db, doctors, user, TODAY } = useStore(); const [sp] = useSearchParams()
  const [tab, setTab] = useState(sp.get('patient') ? 'Book appointment' : "Appointments"); const [date, setDate] = useState(TODAY); const [doc, setDoc] = useState(user.doctorId || ''); const [status, setStatus] = useState('')
  const rows = db.appointments.filter((a) => (!date || a.date === date) && (!doc || a.doctorId === doc) && (!status || a.status === status)).sort((a, b) => a.slot.localeCompare(b.slot))
  return (
    <>
      <PageHeader title="Appointments & Queue" subtitle="Online, walk-in and follow-up bookings with token queue" />
      <DemoNote>SMS/email notifications are shown as “queued (demo)” — no messages are actually sent.</DemoNote>
      <Tabs tabs={['Appointments', 'Book appointment', 'Queue display']} value={tab} onChange={setTab} />
      {tab === 'Appointments' && <Card>
        <div className="mb-3 grid gap-2 sm:grid-cols-3"><Input type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} /><Select aria-label="Doctor" placeholder="All doctors" options={doctors.map((d) => ({ value: d.id, label: d.name }))} value={doc} onChange={(e) => setDoc(e.target.value)} /><Select aria-label="Status" placeholder="All statuses" options={['Booked', 'Waiting', 'In consultation', 'Completed', 'Cancelled']} value={status} onChange={(e) => setStatus(e.target.value)} /></div>
        <Table rows={rows} empty="No appointments for these filters." columns={[{ label: 'Token', render: (r) => <b>{r.token}</b> }, { label: 'Time', key: 'slot' }, { label: 'Patient', render: (r) => <Link className="underline" to={`/patients/${r.patientId}`}>{r.patientName}</Link> }, { label: 'Doctor', key: 'doctorName' }, { label: 'Type', key: 'type' }, { label: 'Status', render: (r) => <Badge>{r.status}</Badge> }, { label: 'Notification', render: (r) => <span className="text-xs text-stone-500">{r.notify}</span> }, { label: 'Actions', render: (r) => <AppointmentActions a={r} /> }]} />
      </Card>}
      {tab === 'Book appointment' && <Card title="New appointment"><BookingForm /></Card>}
      {tab === 'Queue display' && (doctors.filter((d) => d.status !== 'Inactive' && (!user.doctorId || d.id === user.doctorId)).length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{doctors.filter((d) => d.status !== 'Inactive' && (!user.doctorId || d.id === user.doctorId)).map((d) => <QueueBoard key={d.id} doctorId={d.id} />)}</div> : <Card><Empty text="No active doctors available." /></Card>)}
    </>
  )
}
