import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store/store'
import { PageHeader, Card, Badge, Select, Input, Field, Textarea, useAction, Empty, Modal, Letterhead, PrintButton, inr, Table, DemoNote } from '../components/ui'
import { useSlots } from './Doctors'

const blankLine = { medicineId: '', dose: '1-0-1', days: 5 }

export function PrescriptionPrint({ rx, open, onClose }) {
  if (!rx) return null
  return (
    <Modal open={open} onClose={onClose} wide title="Prescription preview" footer={<PrintButton />}>
      <div className="print-area"><Letterhead title="Prescription" />
        <div className="mb-3 grid gap-1 text-sm sm:grid-cols-2"><div><b>Patient:</b> {rx.patientName} ({rx.patientId})</div><div><b>Date:</b> {rx.date}</div><div><b>Doctor:</b> {rx.doctor}</div>{rx.diagnosis && <div><b>Diagnosis:</b> {rx.diagnosis}</div>}</div>
        <div className="text-2xl font-serif text-brand-700">℞</div>
        <Table rowKey="name" rows={rx.items} columns={[{ label: 'Medicine', key: 'name' }, { label: 'Dose', key: 'dose' }, { label: 'Days', key: 'days' }, { label: 'Qty', key: 'qty' }]} />
        {rx.advice && <p className="mt-3 text-sm"><b>Advice:</b> {rx.advice}</p>}
        <div className="mt-10 text-right text-sm">Signature: ____________________</div>
      </div>
    </Modal>
  )
}

function Consultation({ appt, patientId, onDone }) {
  const { db, doctors, medicines, labTests, icd10, actions, user, TODAY } = useStore(); const [run, busy] = useAction()
  const p = db.patients.find((x) => x.id === (appt?.patientId || patientId)); const doc = doctors.find((d) => d.id === (appt?.doctorId || user.doctorId)) || doctors[0] || { id: '', name: 'Duty Doctor', dept: 'General Medicine', fee: 0 }
  const [vitals, setVitals] = useState({ bp: '', pulse: '', temp: '', spo2: '', weight: '' })
  const [notes, setNotes] = useState(''); const [icd, setIcd] = useState(''); const [freeDx, setFreeDx] = useState('')
  const [lines, setLines] = useState([{ ...blankLine }]); const [advice, setAdvice] = useState(''); const [labs, setLabs] = useState([])
  const [followUp, setFollowUp] = useState(''); const [fuSlot, setFuSlot] = useState(''); const [err, setErr] = useState(''); const [preview, setPreview] = useState(null)
  const fu = useSlots(followUp && doc?.id ? doc.id : null, followUp)
  if (!p) return <Empty text="Select a patient from the queue." />
  const history = db.visits.filter((v) => v.patientId === p.id).slice(0, 4)
  const allergyHit = lines.map((l) => medicines.find((m) => m.id === l.medicineId)).filter((m) => m && p.allergies.some((a) => m.generic.toLowerCase().includes(a.toLowerCase().split(' ')[0])))
  const items = lines.filter((l) => l.medicineId).map((l) => { const m = medicines.find((x) => x.id === l.medicineId); const perDay = l.dose.split('-').reduce((s, x) => s + (Number(x) || 0), 0); return { medicineId: m.id, name: m.name, dose: l.dose, days: Number(l.days), qty: perDay * Number(l.days) } })
  const diagnosis = icd ? `${icd} ${icd10.find((x) => x[0] === icd)?.[1]}` : freeDx
  const save = async () => {
    if (!diagnosis.trim()) return setErr('Enter a diagnosis (ICD-10 or free text).')
    if (followUp && !fuSlot) return setErr('Choose a follow-up slot.')
    setErr('')
    await run(() => actions.saveConsultation({ appointmentId: appt?.id, patientId: p.id, patientName: p.name, doctorId: doc.id, doctorName: doc.name, dept: doc.dept, fee: doc.fee, vitals, notes, diagnosis, prescription: { items, advice }, labTests: labs, followUp, followUpSlot: fuSlot }), 'Consultation saved · bill, prescription and lab orders created')
    if (items.length) setPreview({ patientId: p.id, patientName: p.name, doctor: doc.name, date: TODAY, items, advice, diagnosis })
    else onDone()
  }
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <Card title="Patient summary">
        <div className="text-sm"><div className="text-lg font-semibold">{p.name}</div><div className="font-mono text-xs">{p.id}</div><div>{p.age} yrs · {p.gender} · {p.blood || '—'}</div>
          <div className="mt-2 flex flex-wrap gap-1">{p.allergies.map((a) => <Badge key={a} color="red">Allergy: {a}</Badge>)}{p.chronic.map((c) => <Badge key={c} color="amber">{c}</Badge>)}</div>
          <h3 className="mt-3 font-medium">Recent history</h3>{history.length ? <ul className="mt-1 space-y-1">{history.map((v) => <li key={v.id} className="text-xs"><b>{v.date}</b> {v.diagnosis}</li>)}</ul> : <p className="text-xs text-stone-500">First visit</p>}
          <Link className="mt-2 inline-block text-xs text-brand-700 underline" to={`/patients/${p.id}`}>Open full EHR</Link></div>
      </Card>
      <div className="space-y-4 xl:col-span-2">
        <Card title="Examination & vitals">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{[['bp', 'BP (mmHg)', '120/80'], ['pulse', 'Pulse (/min)', '72'], ['temp', 'Temp (°F)', '98.6'], ['spo2', 'SpO2 (%)', '98'], ['weight', 'Weight (kg)', '65']].map(([k, l, ph]) => <Field key={k} label={l}><Input placeholder={ph} value={vitals[k]} onChange={(e) => setVitals({ ...vitals, [k]: e.target.value })} /></Field>)}</div>
          {Number(vitals.spo2) && Number(vitals.spo2) < 92 ? <p className="mt-2 text-sm font-medium text-red-600">⚠ Low SpO2</p> : null}
          <Field label="Examination notes" className="mt-3"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        </Card>
        <Card title="Diagnosis">
          <div className="grid gap-2 sm:grid-cols-2"><Field label="ICD-10 code"><Select placeholder="Search / choose ICD-10" options={icd10.map(([c, d]) => ({ value: c, label: `${c} — ${d}` }))} value={icd} onChange={(e) => setIcd(e.target.value)} /></Field><Field label="or free-text diagnosis"><Input value={freeDx} disabled={!!icd} onChange={(e) => setFreeDx(e.target.value)} /></Field></div>
        </Card>
        <Card title="Prescription" actions={<button className="btn-outline btn-sm" onClick={() => setLines([...lines, { ...blankLine }])}>+ Add medicine</button>}>
          <div className="space-y-2">{lines.map((l, i) => (
            <div key={i} className="grid grid-cols-12 items-end gap-2">
              <Field label="Medicine" className="col-span-12 sm:col-span-6"><Select placeholder="Select medicine" options={medicines.map((m) => ({ value: m.id, label: m.name }))} value={l.medicineId} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, medicineId: e.target.value } : x)))} /></Field>
              <Field label="Dose (M-A-N)" className="col-span-5 sm:col-span-3"><Select options={['1-0-0', '0-0-1', '1-0-1', '1-1-1', '0-1-0', '1-1-1-1']} value={l.dose} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, dose: e.target.value } : x)))} /></Field>
              <Field label="Days" className="col-span-4 sm:col-span-2"><Input type="number" min="1" value={l.days} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, days: e.target.value } : x)))} /></Field>
              <button className="btn-outline btn-sm col-span-3 mb-1 sm:col-span-1" aria-label="Remove medicine" onClick={() => setLines(lines.filter((_, j) => j !== i))}>✕</button>
            </div>))}</div>
          {allergyHit.length > 0 && <p role="alert" className="mt-2 text-sm font-medium text-red-600">⚠ Possible allergy conflict: {allergyHit.map((m) => m.name).join(', ')}</p>}
          <Field label="Advice" className="mt-3"><Input value={advice} onChange={(e) => setAdvice(e.target.value)} /></Field>
        </Card>
        <Card title="Lab orders & follow-up">
          <fieldset><legend className="label">Order lab tests</legend><div className="flex flex-wrap gap-2">{labTests.map((t) => <label key={t.code} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm ring-1 ring-brand-200"><input type="checkbox" checked={labs.includes(t.code)} onChange={(e) => setLabs(e.target.checked ? [...labs, t.code] : labs.filter((x) => x !== t.code))} />{t.name}</label>)}</div></fieldset>
          <div className="mt-3 grid gap-2 sm:grid-cols-2"><Field label="Follow-up date"><Input type="date" min={TODAY} value={followUp} onChange={(e) => { setFollowUp(e.target.value); setFuSlot('') }} /></Field>
            {followUp && <Field label="Follow-up slot">{fu.reason ? <p className="text-sm text-stone-500">{fu.reason}</p> : <Select placeholder="Choose slot" options={fu.slots.filter((s) => s.free).map((s) => s.time)} value={fuSlot} onChange={(e) => setFuSlot(e.target.value)} />}</Field>}</div>
        </Card>
        <Card title="Consultation billing">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>Consultation fee — {doc.name}</span><b>{inr(doc.fee)}</b></div>
          <p className="mt-1 text-xs text-stone-500">Bill is generated automatically on save. Lab tests ({labs.length}) are billed by the lab; medicines by pharmacy.</p>
        </Card>
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <div className="flex flex-wrap gap-2"><button className="btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save consultation'}</button><button className="btn-outline" onClick={onDone}>Back to queue</button></div>
      </div>
      <PrescriptionPrint open={!!preview} rx={preview} onClose={() => { setPreview(null); onDone() }} />
    </div>
  )
}

export default function OPD() {
  const { db, user, doctors, TODAY, actions } = useStore()
  const [docId, setDocId] = useState(user.doctorId || ''); const [sel, setSel] = useState(null); const [walkIn, setWalkIn] = useState('')
  const queue = db.appointments.filter((a) => a.date === TODAY && (!docId || a.doctorId === docId) && ['Booked', 'Waiting', 'In consultation'].includes(a.status)).sort((a, b) => a.token.localeCompare(b.token))
  if (sel) return <><PageHeader title="Doctor consultation" subtitle={sel.appt ? `Token ${sel.appt.token} · ${sel.appt.patientName}` : 'Direct OPD visit'} /><Consultation appt={sel.appt} patientId={sel.patientId} onDone={() => setSel(null)} /></>
  return (
    <>
      <PageHeader title="OPD Management" subtitle="Outpatient registration and consultations" />
      <DemoNote />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Today's OPD queue" className="lg:col-span-2" actions={!user.doctorId && <Select aria-label="Doctor" placeholder="All doctors" options={doctors.map((d) => ({ value: d.id, label: d.name }))} value={docId} onChange={(e) => setDocId(e.target.value)} />}>
          <Table rows={queue} empty="No patients waiting. Register a visit on the right." columns={[{ label: 'Token', render: (r) => <b>{r.token}</b> }, { label: 'Patient', key: 'patientName' }, { label: 'Doctor', key: 'doctorName' }, { label: 'Slot', key: 'slot' }, { label: 'Status', render: (r) => <Badge>{r.status}</Badge> }, { label: '', render: (r) => <button className="btn-primary btn-sm" onClick={() => { actions.setAppointmentStatus(r.id, 'In consultation'); setSel({ appt: r }) }}>{['doctor', 'super_admin', 'hospital_admin'].includes(user.role) ? 'Consult' : 'Open visit'}</button> }]} />
        </Card>
        <Card title="Outpatient registration">
          <p className="mb-2 text-sm text-stone-500">Create an OPD visit for a registered patient without an appointment.</p>
          <Field label="Patient"><Select placeholder="Select patient" options={db.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))} value={walkIn} onChange={(e) => setWalkIn(e.target.value)} /></Field>
          <button className="btn-primary mt-3 w-full" disabled={!walkIn} onClick={() => setSel({ patientId: walkIn })}>Start OPD visit</button>
          <Link to="/patients" className="mt-2 block text-center text-xs text-brand-700 underline">New patient? Register first</Link>
        </Card>
      </div>
      <Card title="Today's completed visits & prescriptions" className="mt-4"><Table rows={db.prescriptions.filter((r) => r.date === TODAY)} empty="No prescriptions yet today." columns={[{ label: 'Rx', key: 'id' }, { label: 'Patient', key: 'patientName' }, { label: 'Doctor', key: 'doctor' }, { label: 'Medicines', render: (r) => r.items.map((i) => i.name).join(', ') }, { label: 'Pharmacy', render: (r) => <Badge>{r.dispensed ? 'Dispensed' : 'Pending'}</Badge> }]} /></Card>
    </>
  )
}
