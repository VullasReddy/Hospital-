import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useStore } from '../store/store'
import { PageHeader, Card, Table, Badge, Select, Input, Field, Modal, useAction, inr, Empty, Tabs, DemoNote } from '../components/ui'
import { withFallback } from '../api/client'
import { doctorApi } from '../api/services'
import { useEffect } from 'react'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const dayName = (date) => DAYS[(new Date(date).getDay() + 6) % 7]

// Free/booked slots for a doctor on a date, honouring schedule and leave.
export function useSlots(doctorId, date) {
  const { doctors, db, slotsFor } = useStore(); const d = doctors.find((x) => x.id === doctorId)
  const [apiSlots, setApiSlots] = useState(null)
  useEffect(() => { setApiSlots(null); if (doctorId && date) withFallback(() => doctorApi.availability(doctorId, date), null).then((r) => r.source === 'api' && setApiSlots(r.data)) }, [doctorId, date])
  if (!d || !date) return { slots: [], reason: 'Select a doctor and date' }
  const leave = db.doctorLeaves.find((l) => l.doctorId === doctorId && l.date === date)
  if (leave) return { slots: [], reason: `On leave: ${leave.reason}` }
  if (!d.days.includes(dayName(date))) return { slots: [], reason: `No OPD on ${dayName(date)} (OPD days: ${d.days.join(', ')})` }
  const booked = db.appointments.filter((a) => a.doctorId === doctorId && a.date === date && a.status !== 'Cancelled').map((a) => a.slot)
  if (apiSlots) return { slots: apiSlots.map((s) => ({ time: s.time || s, free: s.free ?? true })) }
  return { slots: slotsFor(d).map((t) => ({ time: t, free: !booked.includes(t) })) }
}

export default function Doctors() {
  const { doctors, departments } = useStore(); const nav = useNavigate(); const [dept, setDept] = useState(''); const [q, setQ] = useState('')
  const rows = doctors.filter((d) => (!dept || d.dept === dept) && (!q || d.name.toLowerCase().includes(q.toLowerCase())))
  return (
    <>
      <PageHeader title="Doctor Management" subtitle="Directory, schedules and availability" />
      <DemoNote />
      <Card>
        <div className="mb-3 grid gap-2 sm:grid-cols-3"><input className="input sm:col-span-2" aria-label="Search doctors" placeholder="Search doctor" value={q} onChange={(e) => setQ(e.target.value)} /><Select aria-label="Department" placeholder="All departments" options={departments} value={dept} onChange={(e) => setDept(e.target.value)} /></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((d) => (
            <button key={d.id} onClick={() => nav(`/doctors/${d.id}`)} className="card p-4 text-left hover:ring-2 hover:ring-brand-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400">
              <div className="flex items-center gap-3"><div className="grid h-12 w-12 place-items-center rounded-full bg-brand-200 font-semibold text-brand-800">{d.name.split(' ')[1][0]}{d.name.split(' ')[2]?.[0]}</div><div><div className="font-semibold">{d.name}</div><div className="text-xs text-stone-500">{d.dept} · {d.qual}</div></div></div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs"><Badge color={d.onDuty ? 'green' : 'gray'}>{d.onDuty ? 'On duty' : 'Off today'}</Badge><span>{inr(d.fee)} fee</span><span>· {d.days.join(', ')}</span></div>
            </button>
          ))}
          {!rows.length && <Empty text="No doctors match." />}
        </div>
      </Card>
    </>
  )
}

export function DoctorProfile() {
  const { id } = useParams(); const { doctors, db, doctorPerformance, actions, user, TODAY } = useStore(); const [run] = useAction()
  const d = doctors.find((x) => x.id === id); const [tab, setTab] = useState('Profile'); const [date, setDate] = useState(TODAY); const [leave, setLeave] = useState(false); const [lv, setLv] = useState({ date: '', reason: '' })
  const { slots, reason } = useSlots(id, date)
  if (!d) return <Empty text="Doctor not found" />
  const perf = doctorPerformance.find((p) => p.doctorId === id)
  const history = db.appointments.filter((a) => a.doctorId === id && a.status === 'Completed')
  const canManage = ['super_admin', 'hospital_admin'].includes(user.role) || user.doctorId === id
  return (
    <>
      <PageHeader title={d.name} subtitle={`${d.dept} · ${d.qual}`} actions={<><Link className="btn-outline" to="/doctors">← Directory</Link>{canManage && <button className="btn-primary" onClick={() => setLeave(true)}>Mark leave / unavailable</button>}</>} />
      <Tabs tabs={['Profile', 'Weekly schedule', 'Availability', 'Consultation history', 'Performance']} value={tab} onChange={setTab} />
      {tab === 'Profile' && <Card><dl className="grid gap-3 text-sm sm:grid-cols-3">{[['Registration no.', d.reg], ['Experience', `${d.exp} years`], ['Consultation fee', inr(d.fee)], ['Contact', d.phone], ['Department', d.dept], ['Qualifications', d.qual]].map(([k, v]) => <div key={k}><dt className="text-xs text-stone-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl></Card>}
      {tab === 'Weekly schedule' && <Card><div className="grid grid-cols-7 gap-1 text-center text-xs sm:text-sm">{DAYS.map((day) => <div key={day} className={`rounded-lg p-2 ${d.days.includes(day) ? 'bg-brand-100 text-brand-900' : 'bg-stone-50 text-stone-400'}`}><div className="font-semibold">{day}</div>{d.days.includes(day) ? <div>{d.start}–{d.end}</div> : <div>—</div>}</div>)}</div><p className="mt-3 text-sm text-stone-500">Slot duration: {d.slot} minutes.</p>
        <h3 className="mt-4 font-semibold">Leave / unavailable dates</h3><Table rowKey="date" rows={db.doctorLeaves.filter((l) => l.doctorId === id)} columns={[{ label: 'Date', key: 'date' }, { label: 'Reason', key: 'reason' }]} empty="No leave marked" /></Card>}
      {tab === 'Availability' && <Card><Field label="Date" className="mb-3 max-w-xs"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>{reason ? <Empty text={reason} /> : <div className="flex flex-wrap gap-2">{slots.map((s) => <span key={s.time} className={`rounded-lg px-3 py-1.5 text-sm ring-1 ${s.free ? 'bg-emerald-50 ring-emerald-200' : 'bg-stone-100 text-stone-400 line-through ring-stone-200'}`}>{s.time}</span>)}</div>}<p className="mt-2 text-xs text-stone-500">Green = free, struck = booked.</p></Card>}
      {tab === 'Consultation history' && <Card><Table rows={history} columns={[{ label: 'Date', key: 'date' }, { label: 'Patient', render: (r) => <Link className="underline" to={`/patients/${r.patientId}`}>{r.patientName}</Link> }, { label: 'Token', key: 'token' }, { label: 'Type', key: 'type' }]} empty="No completed consultations yet." /></Card>}
      {tab === 'Performance' && perf && <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{[['Patients seen (30d)', perf.patients], ['Revenue (30d)', inr(perf.revenue)], ['Avg consult time', `${perf.avgMins} min`], ['Follow-up rate', `${perf.followUp}%`], ['Patient rating', `${perf.rating} / 5`]].map(([k, v]) => <div key={k} className="card p-4"><div className="text-xs text-stone-500">{k}</div><div className="text-lg font-semibold text-brand-900">{v}</div></div>)}</div>}
      <Modal open={leave} title="Mark leave / unavailable" onClose={() => setLeave(false)} footer={<button className="btn-primary" disabled={!lv.date} onClick={async () => { await run(async () => actions.addDoctorLeave({ doctorId: id, ...lv }), 'Leave saved — bookings blocked for that date'); setLeave(false) }}>Save</button>}>
        <div className="grid gap-3"><Field label="Date"><Input type="date" value={lv.date} onChange={(e) => setLv({ ...lv, date: e.target.value })} /></Field><Field label="Reason"><Input value={lv.reason} onChange={(e) => setLv({ ...lv, reason: e.target.value })} /></Field></div>
      </Modal>
    </>
  )
}
