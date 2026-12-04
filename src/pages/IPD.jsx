import { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useStore } from '../store/store'
import { PageHeader, Card, Badge, Select, Input, Field, Textarea, useAction, Empty, Modal, Confirm, Letterhead, PrintButton, inr, Table, Tabs, DemoNote } from '../components/ui'

const bedColor = { Available: 'bg-emerald-50 ring-emerald-300', Occupied: 'bg-red-50 ring-red-300', Cleaning: 'bg-amber-50 ring-amber-300', Reserved: 'bg-violet-50 ring-violet-300' }

function AdmitForm({ onDone }) {
  const { db, doctors, wards, actions } = useStore(); const [sp] = useSearchParams(); const [run, busy] = useAction()
  const [v, setV] = useState({ patientId: sp.get('admit') || '', doctor: '', wardId: '', bedId: '', reason: '', advance: '', attendant: '' }); const [err, setErr] = useState('')
  const freeBeds = db.beds.filter((b) => b.status === 'Available' && (!v.wardId || b.wardId === v.wardId))
  const submit = async (e) => {
    e.preventDefault(); const p = db.patients.find((x) => x.id === v.patientId)
    if (!p || !v.doctor || !v.bedId || !v.reason) return setErr('Patient, doctor, bed and reason are required.')
    if (p.status === 'Admitted') return setErr('This patient is already admitted.')
    setErr(''); await run(() => actions.admit({ ...v, patientName: p.name, advance: Number(v.advance) || 0, diagnosis: v.reason }), `${p.name} admitted`); onDone()
  }
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <Field label="Patient *"><Select placeholder="Select patient" options={db.patients.filter((p) => p.status !== 'Admitted').map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))} value={v.patientId} onChange={(e) => setV({ ...v, patientId: e.target.value })} /></Field>
      <Field label="Admitting doctor *"><Select placeholder="Select doctor" options={doctors.map((d) => d.name)} value={v.doctor} onChange={(e) => setV({ ...v, doctor: e.target.value })} /></Field>
      <Field label="Ward"><Select placeholder="Any ward" options={wards.map((w) => ({ value: w.id, label: `${w.name} (${inr(w.charge)}/day)` }))} value={v.wardId} onChange={(e) => setV({ ...v, wardId: e.target.value, bedId: '' })} /></Field>
      <Field label={`Bed * (${freeBeds.length} available)`}><Select placeholder="Select bed" options={freeBeds.map((b) => ({ value: b.id, label: `${b.label} · ${b.ward}` }))} value={v.bedId} onChange={(e) => setV({ ...v, bedId: e.target.value })} /></Field>
      <Field label="Advance payment (₹)"><Input type="number" min="0" value={v.advance} onChange={(e) => setV({ ...v, advance: e.target.value })} /></Field>
      <Field label="Attendant details"><Input placeholder="Name · relation · phone" value={v.attendant} onChange={(e) => setV({ ...v, attendant: e.target.value })} /></Field>
      <Field label="Reason for admission *" className="sm:col-span-2 lg:col-span-3"><Textarea value={v.reason} onChange={(e) => setV({ ...v, reason: e.target.value })} /></Field>
      {err && <p role="alert" className="text-sm text-red-600 sm:col-span-2 lg:col-span-3">{err}</p>}
      <div><button className="btn-primary" disabled={busy}>{busy ? 'Admitting…' : 'Admit patient'}</button></div>
      <p className="text-xs text-stone-500 sm:col-span-2">Advance is recorded for billing display only — no payment is processed.</p>
    </form>
  )
}

export function DischargePrint({ ad, open, onClose }) {
  const { db } = useStore(); if (!ad) return null
  const bed = db.beds.find((b) => b.id === ad.bedId); const s = ad.summary || {}
  return (
    <Modal open={open} onClose={onClose} wide title="Discharge summary" footer={<PrintButton />}>
      <div className="print-area text-sm"><Letterhead title="Discharge Summary" />
        <div className="grid gap-1 sm:grid-cols-2"><div><b>Patient:</b> {ad.patientName} ({ad.patientId})</div><div><b>IP No:</b> {ad.id}</div><div><b>Admitted:</b> {ad.admittedOn}</div><div><b>Discharged:</b> {ad.dischargedOn || '(preview)'}</div><div><b>Consultant:</b> {ad.doctor}</div><div><b>Bed:</b> {bed?.label}</div></div>
        {[['Diagnosis', s.diagnosis || ad.diagnosis], ['Treatment given', s.treatment || ad.notes.map((n) => n.text).join(' ')], ['Medicines on discharge', s.medicines], ['Advice & follow-up', s.advice]].map(([k, v]) => <div key={k} className="mt-3"><div className="font-semibold text-brand-800">{k}</div><div className="whitespace-pre-wrap">{v || '—'}</div></div>)}
        <div className="mt-10 text-right">Consultant signature: ____________________</div>
      </div>
    </Modal>
  )
}

function AdmissionDetail({ ad, onClose }) {
  const { db, actions, user } = useStore(); const [run] = useAction()
  const [toBed, setToBed] = useState(''); const [note, setNote] = useState({ type: user.role === 'nurse' ? 'Nurse note' : 'Doctor round', text: '', vitals: '', meds: '' })
  const [dis, setDis] = useState(false); const [sum, setSum] = useState({ diagnosis: ad.diagnosis, treatment: '', medicines: '', advice: '' }); const [confirm, setConfirm] = useState(false); const [print, setPrint] = useState(false)
  const bed = db.beds.find((b) => b.id === ad.bedId); const active = ad.status === 'Admitted'
  const days = Math.max(1, Math.round((new Date() - new Date(ad.admittedOn)) / 864e5))
  return (
    <Modal open wide title={`${ad.id} · ${ad.patientName}`} onClose={onClose}>
      <div className="grid gap-3 text-sm sm:grid-cols-3"><div><b>Bed:</b> {bed?.label} ({bed?.ward})</div><div><b>Doctor:</b> {ad.doctor}</div><div><b>Status:</b> <Badge>{ad.status}</Badge></div><div><b>Admitted:</b> {ad.admittedOn} ({days} d)</div><div><b>Advance:</b> {inr(ad.advance)}</div><div><b>Attendant:</b> {ad.attendant || '—'}</div><div className="sm:col-span-3"><b>Reason:</b> {ad.reason}</div></div>
      <h3 className="mt-4 font-semibold">Daily treatment records</h3>
      <ul className="mt-2 space-y-2">{ad.notes.map((n, i) => <li key={i} className="rounded-lg bg-brand-50 p-2 text-sm"><div className="flex justify-between text-xs text-stone-500"><span><Badge color="brand">{n.type}</Badge> {n.by}</span><span>{n.at}</span></div><div>{n.text}</div>{n.vitals && <div className="text-xs">Vitals: {n.vitals}</div>}{n.meds && <div className="text-xs">Medicines given: {n.meds}</div>}</li>)}{!ad.notes.length && <li className="text-sm text-stone-500">No notes yet.</li>}</ul>
      {active && ['doctor', 'nurse', 'super_admin', 'hospital_admin'].includes(user.role) && <form className="mt-3 grid gap-2 sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); if (!note.text) return; actions.addTreatmentNote(ad.id, note); setNote({ ...note, text: '', vitals: '', meds: '' }) }}>
        <Select aria-label="Note type" options={['Doctor round', 'Nurse note', 'Procedure', 'Medication']} value={note.type} onChange={(e) => setNote({ ...note, type: e.target.value })} />
        <Input aria-label="Vitals" placeholder="Vitals e.g. BP 120/80 · P 80" value={note.vitals} onChange={(e) => setNote({ ...note, vitals: e.target.value })} />
        <Input aria-label="Medicines given" placeholder="Medicines given" value={note.meds} onChange={(e) => setNote({ ...note, meds: e.target.value })} />
        <Input aria-label="Note" placeholder="Note *" value={note.text} onChange={(e) => setNote({ ...note, text: e.target.value })} />
        <button className="btn-primary btn-sm sm:col-span-4 sm:justify-self-start">Add record</button></form>}
      <h3 className="mt-4 font-semibold">Transfer history</h3>
      <Table rowKey="at" rows={ad.transfers.map((t, i) => ({ ...t, at: `${t.at}#${i}` }))} columns={[{ label: 'Date', render: (r) => r.at.split('#')[0] }, { label: 'From', key: 'from' }, { label: 'To', key: 'to' }, { label: 'By', key: 'by' }]} />
      {active && <div className="mt-3 flex flex-wrap items-end gap-2"><Field label="Transfer to bed"><Select placeholder="Select available bed" options={db.beds.filter((b) => b.status === 'Available').map((b) => ({ value: b.id, label: `${b.label} · ${b.ward}` }))} value={toBed} onChange={(e) => setToBed(e.target.value)} /></Field><button className="btn-outline" disabled={!toBed} onClick={() => { actions.transfer(ad.id, toBed); setToBed('') }}>Transfer</button></div>}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-brand-100 pt-3">
        {active && ['doctor', 'super_admin', 'hospital_admin'].includes(user.role) && <button className="btn-primary" onClick={() => setDis(true)}>Discharge…</button>}
        <button className="btn-outline" onClick={() => setPrint(true)}>Discharge summary preview</button>
        <Link className="btn-outline" to={`/billing?patient=${ad.patientId}`}>Final bill</Link>
      </div>
      {dis && <div className="mt-3 grid gap-2 rounded-xl bg-brand-50 p-3">{[['diagnosis', 'Final diagnosis'], ['treatment', 'Treatment given'], ['medicines', 'Medicines on discharge'], ['advice', 'Advice & follow-up']].map(([k, l]) => <Field key={k} label={l}><Textarea value={sum[k]} onChange={(e) => setSum({ ...sum, [k]: e.target.value })} /></Field>)}<button className="btn-danger justify-self-start" onClick={() => setConfirm(true)}>Confirm discharge</button></div>}
      <Confirm open={confirm} title="Discharge patient?" message={`${ad.patientName} will be discharged and bed ${bed?.label} marked for cleaning. A final bill should be settled in Billing.`} confirmLabel="Discharge" danger onClose={() => setConfirm(false)} onConfirm={async () => { await run(() => actions.discharge(ad.id, sum), 'Patient discharged'); setConfirm(false); setDis(false); setPrint(true) }} />
      <DischargePrint open={print} ad={{ ...ad, summary: ad.summary || sum }} onClose={() => setPrint(false)} />
    </Modal>
  )
}

export default function IPD() {
  const { db, wards, rooms, actions, user } = useStore(); const [sp] = useSearchParams()
  const [tab, setTab] = useState(sp.get('admit') ? 'Admit patient' : 'Bed board'); const [ward, setWard] = useState(''); const [sel, setSel] = useState(null); const [bedSel, setBedSel] = useState(null)
  const ad = sel && db.admissions.find((a) => a.id === sel)
  const counts = ['Available', 'Occupied', 'Cleaning', 'Reserved'].map((s) => [s, db.beds.filter((b) => b.status === s).length])
  return (
    <>
      <PageHeader title="IPD Management" subtitle="Admissions, beds, wards and discharge" />
      <DemoNote />
      <Tabs tabs={['Bed board', 'Admissions', 'Admit patient', 'Wards & rooms']} value={tab} onChange={setTab} />
      {tab === 'Bed board' && <Card actions={<Select aria-label="Ward" placeholder="All wards" options={wards.map((w) => ({ value: w.id, label: w.name }))} value={ward} onChange={(e) => setWard(e.target.value)} />} title={<span className="flex flex-wrap gap-2 text-sm font-normal">{counts.map(([s, n]) => <Badge key={s}>{`${s}: ${n}`}</Badge>)}</span>}>
        {wards.filter((w) => !ward || w.id === ward).map((w) => <div key={w.id} className="mb-4"><h3 className="mb-2 font-semibold text-brand-900">{w.name} <span className="text-xs font-normal text-stone-500">{w.type} · {inr(w.charge)}/day</span></h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">{db.beds.filter((b) => b.wardId === w.id).map((b) => { const p = db.patients.find((x) => x.id === b.patientId); const a = db.admissions.find((x) => x.bedId === b.id && x.status === 'Admitted'); return <button key={b.id} onClick={() => (a ? setSel(a.id) : setBedSel(b))} className={`rounded-xl p-2 text-left text-xs ring-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${bedColor[b.status]}`}><div className="font-semibold">🛏 {b.label}</div><div>{b.status}</div>{p && <div className="truncate font-medium">{p.name}</div>}</button> })}</div></div>)}
      </Card>}
      {tab === 'Admissions' && <Card><Table rows={db.admissions} onRowClick={(r) => setSel(r.id)} columns={[{ label: 'IP No', key: 'id' }, { label: 'Patient', key: 'patientName' }, { label: 'Bed', render: (r) => db.beds.find((b) => b.id === r.bedId)?.label }, { label: 'Doctor', key: 'doctor' }, { label: 'Admitted', key: 'admittedOn' }, { label: 'Advance', render: (r) => inr(r.advance) }, { label: 'Status', render: (r) => <Badge>{r.status}</Badge> }]} /></Card>}
      {tab === 'Admit patient' && <Card title="Inpatient admission">{['nurse'].includes(user.role) ? <Empty text="Admissions are handled by reception, doctors or admin." /> : <AdmitForm onDone={() => setTab('Admissions')} />}</Card>}
      {tab === 'Wards & rooms' && <div className="grid gap-4 lg:grid-cols-2"><Card title="Wards"><Table rows={wards} columns={[{ label: 'Ward', key: 'name' }, { label: 'Type', key: 'type' }, { label: 'Capacity', render: (w) => db.beds.filter((b) => b.wardId === w.id).length }, { label: 'Occupied', render: (w) => db.beds.filter((b) => b.wardId === w.id && b.status === 'Occupied').length }, { label: 'Charge/day', render: (w) => inr(w.charge) }]} /></Card><Card title="Rooms & tariffs"><Table rows={rooms} columns={[{ label: 'Room', key: 'id' }, { label: 'Type', key: 'type' }, { label: 'Daily tariff', render: (r) => inr(r.tariff) }]} /></Card></div>}
      {ad && <AdmissionDetail ad={ad} onClose={() => setSel(null)} />}
      <Modal open={!!bedSel} title={`Bed ${bedSel?.label}`} onClose={() => setBedSel(null)}>
        <p className="mb-3 text-sm">Current status: <Badge>{bedSel?.status}</Badge></p>
        <div className="flex flex-wrap gap-2">{['Available', 'Cleaning', 'Reserved'].filter((s) => s !== bedSel?.status).map((s) => <button key={s} className="btn-outline" onClick={() => { actions.setBedStatus(bedSel.id, s); setBedSel(null) }}>Mark {s}</button>)}{bedSel?.status === 'Available' && <button className="btn-primary" onClick={() => { setBedSel(null); setTab('Admit patient') }}>Admit here</button>}</div>
      </Modal>
    </>
  )
}
