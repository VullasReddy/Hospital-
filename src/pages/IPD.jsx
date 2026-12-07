import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useStore } from '../store/store'
import { PageHeader, Card, Badge, Select, Input, Field, Textarea, useAction, useForm, Empty, Modal, Confirm, Letterhead, PrintButton, inr, Table, Tabs, DemoNote } from '../components/ui'
import { isApiConfigured } from '../api/client'

const bedColor = {
  Available: 'bg-emerald-50 ring-emerald-300',
  Occupied: 'bg-red-50 ring-red-300',
  Cleaning: 'bg-amber-50 ring-amber-300',
  Maintenance: 'bg-stone-100 ring-stone-300',
  Reserved: 'bg-violet-50 ring-violet-300',
}

function WardForm({ open, onClose, ward }) {
  const { departments, actions, toast } = useStore()
  const [err, setErr] = useState('')
  const init = ward
    ? { name: ward.name || '', code: ward.code || '', type: ward.type || 'General', dept: ward.dept || '', floor: ward.floor || '', charge: ward.charge ?? '', description: ward.description || '', status: ward.status || 'Active' }
    : { name: '', code: '', type: 'General', dept: '', floor: '', charge: '', description: '', status: 'Active' }
  const f = useForm(init, (v) => {
    const e = {}
    if (!v.name?.trim()) e.name = 'Ward name is required'
    if (!v.code?.trim()) e.code = 'Ward code is required'
    if (!v.type) e.type = 'Select ward type'
    if (!v.dept) e.dept = 'Select department'
    if (!v.floor?.trim()) e.floor = 'Floor is required'
    return e
  })
  const save = () => {
    setErr('')
    if (!f.check()) return
    try {
      if (ward) {
        actions.updateWard(ward.id, f.values)
        toast(isApiConfigured() ? 'Ward updated' : 'Ward updated locally (saved in browser)')
      } else {
        actions.addWard(f.values)
        toast(isApiConfigured() ? 'Ward created' : 'Ward created locally (saved in browser)')
      }
      onClose()
    } catch (e) { setErr(e.message) }
  }
  return (
    <Modal open={open} onClose={onClose} wide title={ward ? `Edit Ward · ${ward.name}` : 'Add New Ward'} footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>{ward ? 'Update Ward' : 'Save Ward'}</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Ward Name *" error={f.errors.name}><Input placeholder="e.g. General Ward" {...f.bind('name')} /></Field>
        <Field label="Ward Code *" error={f.errors.code}><Input placeholder="e.g. GW" {...f.bind('code')} /></Field>
        <Field label="Ward Type *" error={f.errors.type}><Select options={['General', 'ICU', 'Emergency', 'Private']} {...f.bind('type')} /></Field>
        <Field label="Department *" error={f.errors.dept}><Select placeholder="Select department" options={departments} {...f.bind('dept')} /></Field>
        <Field label="Floor *" error={f.errors.floor}><Input placeholder="e.g. 1st Floor" {...f.bind('floor')} /></Field>
        <Field label="Daily Charge (₹)"><Input type="number" min="0" placeholder="e.g. 1500" {...f.bind('charge')} /></Field>
        <Field label="Status *"><Select options={['Active', 'Inactive']} {...f.bind('status')} /></Field>
        <Field label="Description" className="sm:col-span-2"><Textarea placeholder="Optional notes about the ward" {...f.bind('description')} /></Field>
      </div>
      {err && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
    </Modal>
  )
}

function RoomForm({ open, onClose, room }) {
  const { wards, actions, toast } = useStore()
  const [err, setErr] = useState('')
  const init = room
    ? { roomNumber: room.roomNumber || room.id || '', type: room.type || 'General', wardId: room.wardId || '', bedCount: room.bedCount ?? 1, tariff: room.tariff ?? '' }
    : { roomNumber: '', type: 'General', wardId: wards[0]?.id || '', bedCount: 1, tariff: '' }
  const f = useForm(init, (v) => {
    const e = {}
    if (!v.wardId) e.wardId = 'Select an associated ward'
    if (!v.roomNumber?.trim()) e.roomNumber = 'Room number is required'
    if (!v.type) e.type = 'Select room type'
    if (!v.bedCount || Number(v.bedCount) < 1) e.bedCount = 'Enter number of beds (at least 1)'
    return e
  })
  const save = () => {
    setErr('')
    if (!f.check()) return
    try {
      if (room) {
        actions.updateRoom(room.id, f.values)
        toast('Room updated locally (saved in browser)')
      } else {
        actions.addRoom(f.values)
        toast('Room created locally (saved in browser)')
      }
      onClose()
    } catch (e) { setErr(e.message) }
  }
  return (
    <Modal open={open} onClose={onClose} title={room ? `Edit Room · ${room.roomNumber || room.id}` : 'Add New Room'} footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>{room ? 'Update Room' : 'Save Room'}</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Associated Ward *" error={f.errors.wardId} className="sm:col-span-2"><Select placeholder="Select ward" options={wards.map((w) => ({ value: w.id, label: `${w.name} (${w.code || w.type})` }))} {...f.bind('wardId')} /></Field>
        <Field label="Room Number *" error={f.errors.roomNumber}><Input placeholder="e.g. 101" {...f.bind('roomNumber')} /></Field>
        <Field label="Room Type *" error={f.errors.type}><Select options={['General', 'Private', 'Semi-private', 'ICU', 'Emergency']} {...f.bind('type')} /></Field>
        <Field label="Number of Beds *" error={f.errors.bedCount}><Input type="number" min="1" {...f.bind('bedCount')} /></Field>
        <Field label="Daily Tariff (₹)"><Input type="number" min="0" placeholder="e.g. 1500" {...f.bind('tariff')} /></Field>
      </div>
      {err && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
    </Modal>
  )
}

function BedForm({ open, onClose, bed }) {
  const { wards, rooms, actions, toast } = useStore()
  const [err, setErr] = useState('')
  const init = bed
    ? { label: bed.label || '', wardId: bed.wardId || '', roomId: bed.roomId || '', type: bed.type || 'Standard', status: bed.status || 'Available' }
    : { label: '', wardId: wards[0]?.id || '', roomId: '', type: 'Standard', status: 'Available' }
  const f = useForm(init, (v) => {
    const e = {}
    if (!v.wardId) e.wardId = 'Select a ward'
    if (!v.roomId) e.roomId = 'Select a room'
    if (!v.label?.trim()) e.label = 'Bed number is required'
    if (!v.type) e.type = 'Select bed type'
    return e
  })
  const wardRooms = rooms.filter((r) => r.wardId === f.values.wardId)
  const isOccupied = bed?.status === 'Occupied'
  const save = () => {
    setErr('')
    if (!f.check()) return
    try {
      if (bed) {
        actions.updateBed(bed.id, f.values)
        toast('Bed updated locally (saved in browser)')
      } else {
        actions.addBed(f.values)
        toast('Bed created locally (saved in browser)')
      }
      onClose()
    } catch (e) { setErr(e.message) }
  }
  return (
    <Modal open={open} onClose={onClose} title={bed ? `Edit Bed · ${bed.label}` : 'Add New Bed'} footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save}>{bed ? 'Update Bed' : 'Save Bed'}</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Ward *" error={f.errors.wardId}><Select placeholder="Select ward" options={wards.map((w) => ({ value: w.id, label: w.name }))} value={f.values.wardId} onChange={(e) => f.setValues((v) => ({ ...v, wardId: e.target.value, roomId: '' }))} /></Field>
        <Field label="Room *" error={f.errors.roomId}><Select placeholder={wardRooms.length ? 'Select room' : 'Add a room first'} options={wardRooms.map((r) => ({ value: r.id, label: `Room ${r.roomNumber || r.id} (${r.type})` }))} {...f.bind('roomId')} /></Field>
        <Field label="Bed Number *" error={f.errors.label}><Input placeholder="e.g. GW-001" {...f.bind('label')} /></Field>
        <Field label="Bed Type *" error={f.errors.type}><Select options={['Standard', 'ICU', 'Ventilator', 'Isolation', 'Paediatric']} {...f.bind('type')} /></Field>
        <Field label="Bed Status *" className="sm:col-span-2">
          <Select disabled={isOccupied} options={isOccupied ? ['Occupied'] : ['Available', 'Cleaning', 'Maintenance']} {...f.bind('status')} />
          {isOccupied && <span className="mt-1 block text-xs text-stone-500">Occupied bed status changes automatically on patient discharge.</span>}
        </Field>
      </div>
      {err && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
    </Modal>
  )
}

function AdmitForm({ onDone }) {
  const { db, doctors, wards, actions } = useStore(); const [sp] = useSearchParams(); const [run, busy] = useAction()
  const [v, setV] = useState({ patientId: sp.get('admit') || '', doctorId: '', wardId: '', bedId: '', reason: '', advance: '', attendant: '' }); const [err, setErr] = useState('')
  const [patientQuery, setPatientQuery] = useState('')

  useEffect(() => {
    const pre = sp.get('admit')
    if (pre) setV((x) => ({ ...x, patientId: pre }))
  }, [sp])

  const activeAdmittedIds = new Set(db.admissions.filter((a) => a.status === 'Admitted').map((a) => String(a.patientId)))
  const eligiblePatients = db.patients.filter((p) => p.status !== 'Admitted' && !activeAdmittedIds.has(String(p.id)))
  const q = patientQuery.trim().toLowerCase()
  const filteredPatients = q ? eligiblePatients.filter((p) => `${p.name} ${p.id} ${p.phone || ''}`.toLowerCase().includes(q)) : eligiblePatients

  const activeDoctors = doctors.filter((d) => d.status !== 'Inactive')
  const activeWards = wards.filter((w) => w.status !== 'Inactive')
  const activeWardIds = new Set(activeWards.map((w) => String(w.id)))
  const freeBeds = db.beds.filter((b) => b.status === 'Available' && activeWardIds.has(String(b.wardId)) && (!v.wardId || String(b.wardId) === String(v.wardId)))
  const submit = async (e) => {
    e.preventDefault()
    const p = db.patients.find((x) => String(x.id) === String(v.patientId))
    const doc = activeDoctors.find((d) => String(d.id) === String(v.doctorId))
    if (!p || !doc || !v.bedId || !v.reason) return setErr('Patient, doctor, bed and reason are required.')
    if (p.status === 'Admitted' || activeAdmittedIds.has(String(p.id))) return setErr('This patient is already admitted.')
    setErr('')
    await run(() => actions.admit({ ...v, patientId: p.id, patientName: p.name, doctorId: doc.id, doctor: doc.name, advance: Number(v.advance) || 0, diagnosis: v.reason }), `${p.name} admitted`)
    onDone()
  }
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <div className="space-y-1.5">
        <Field label={`Patient * (${eligiblePatients.length} eligible)`}>
          <Input
            aria-label="Search patient by name or ID"
            placeholder="Search name or Patient ID..."
            value={patientQuery}
            onChange={(e) => {
              const nextQ = e.target.value
              setPatientQuery(nextQ)
              const t = nextQ.trim().toLowerCase()
              const matches = t ? eligiblePatients.filter((p) => `${p.name} ${p.id} ${p.phone || ''}`.toLowerCase().includes(t)) : eligiblePatients
              if (v.patientId && !matches.some((p) => String(p.id) === String(v.patientId))) setV((x) => ({ ...x, patientId: '' }))
            }}
            className="input mb-1.5"
          />
          <Select
            placeholder={eligiblePatients.length ? (filteredPatients.length ? 'Select patient' : 'No matching patients') : 'No eligible patients'}
            options={filteredPatients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))}
            value={v.patientId}
            onChange={(e) => setV({ ...v, patientId: e.target.value })}
          />
        </Field>
        {!db.patients.length ? (
          <p className="text-xs text-amber-700">No registered patients found. <Link to="/patients" className="underline font-medium">Register a patient</Link> first.</p>
        ) : !eligiblePatients.length ? (
          <p className="text-xs text-amber-700">No eligible patients available (all registered patients are currently admitted).</p>
        ) : !filteredPatients.length ? (
          <p className="text-xs text-stone-500">No eligible patients match “{patientQuery}”.</p>
        ) : null}
      </div>
      <div className="space-y-1.5">
        <Field label={`Admitting doctor * (${activeDoctors.length} active)`}>
          <Select
            placeholder={activeDoctors.length ? 'Select doctor' : 'No active doctors'}
            options={activeDoctors.map((d) => ({ value: d.id, label: `${d.name}${d.dept ? ` (${d.dept})` : ''}` }))}
            value={v.doctorId}
            onChange={(e) => setV({ ...v, doctorId: e.target.value })}
          />
        </Field>
        {!activeDoctors.length && (
          <p className="text-xs text-amber-700">No active doctors found. <Link to="/doctors" className="underline font-medium">Add a doctor</Link> first.</p>
        )}
      </div>
      <Field label="Ward"><Select placeholder="Any active ward" options={activeWards.map((w) => ({ value: w.id, label: `${w.name} (${inr(w.charge)}/day)` }))} value={v.wardId} onChange={(e) => setV({ ...v, wardId: e.target.value, bedId: '' })} /></Field>
      <Field label={`Bed * (${freeBeds.length} available)`}><Select placeholder="Select bed" options={freeBeds.map((b) => ({ value: b.id, label: `${b.label}${b.roomNumber ? ` · Rm ${b.roomNumber}` : ''} · ${b.ward}` }))} value={v.bedId} onChange={(e) => setV({ ...v, bedId: e.target.value })} /></Field>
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
  const { db, wards, rooms, actions, user, toast } = useStore(); const [sp] = useSearchParams()
  const [tab, setTab] = useState(sp.get('admit') ? 'Admit patient' : 'Bed board'); const [ward, setWard] = useState(''); const [sel, setSel] = useState(null); const [bedSel, setBedSel] = useState(null)
  const [wardModal, setWardModal] = useState({ open: false, item: null })
  const [roomModal, setRoomModal] = useState({ open: false, item: null })
  const [bedModal, setBedModal] = useState({ open: false, item: null })
  const [viewItem, setViewItem] = useState(null) // { kind: 'ward' | 'room' | 'bed', item }
  const [delItem, setDelItem] = useState(null) // { kind: 'ward' | 'room' | 'bed', item }

  const canManage = ['super_admin', 'hospital_admin'].includes(user.role)
  const ad = sel && db.admissions.find((a) => a.id === sel)
  const counts = ['Available', 'Occupied', 'Cleaning', 'Maintenance'].map((s) => [s, db.beds.filter((b) => b.status === s).length])

  const handleDelete = () => {
    if (!delItem) return
    try {
      if (delItem.kind === 'ward') actions.deleteWard(delItem.item.id)
      if (delItem.kind === 'room') actions.deleteRoom(delItem.item.id)
      if (delItem.kind === 'bed') actions.deleteBed(delItem.item.id)
      toast(`${delItem.kind[0].toUpperCase() + delItem.kind.slice(1)} deleted`)
      setDelItem(null)
    } catch (e) {
      toast(e.message, 'error')
      setDelItem(null)
    }
  }

  return (
    <>
      <PageHeader
        title="IPD Management"
        subtitle="Admissions, beds, wards and discharge"
        actions={canManage && <button className="btn-primary" onClick={() => setWardModal({ open: true, item: null })}>+ Add New Ward</button>}
      />
      {!isApiConfigured() && <DemoNote>Local mode: ward, room, bed, and admission records are saved in browser storage.</DemoNote>}
      <Tabs tabs={['Bed board', 'Admissions', 'Admit patient', 'Wards & rooms']} value={tab} onChange={setTab} />

      {tab === 'Bed board' && <Card actions={<Select aria-label="Ward" placeholder="All wards" options={wards.map((w) => ({ value: w.id, label: w.name }))} value={ward} onChange={(e) => setWard(e.target.value)} />} title={<span className="flex flex-wrap gap-2 text-sm font-normal">{counts.map(([s, n]) => <Badge key={s}>{`${s}: ${n}`}</Badge>)}</span>}>
        {wards.length ? wards.filter((w) => !ward || w.id === ward).map((w) => {
          const wBeds = db.beds.filter((b) => b.wardId === w.id)
          return (
            <div key={w.id} className="mb-4">
              <h3 className="mb-2 flex items-center gap-2 font-semibold text-brand-900">
                <span>{w.name}</span>
                <span className="text-xs font-normal text-stone-500">{w.type}{w.floor ? ` · ${w.floor}` : ''} · {inr(w.charge)}/day</span>
                {w.status === 'Inactive' && <Badge color="gray">Inactive</Badge>}
              </h3>
              {wBeds.length ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
                  {wBeds.map((b) => {
                    const p = db.patients.find((x) => x.id === b.patientId)
                    const a = db.admissions.find((x) => x.bedId === b.id && x.status === 'Admitted')
                    return (
                      <button key={b.id} onClick={() => (a ? setSel(a.id) : setBedSel(b))} className={`rounded-xl p-2 text-left text-xs ring-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${bedColor[b.status] || 'bg-white ring-stone-200'}`}>
                        <div className="font-semibold">🛏 {b.label}</div>
                        <div>{b.status}</div>
                        {b.roomNumber && <div className="text-[11px] text-stone-500">Rm {b.roomNumber}</div>}
                        {p && <div className="truncate font-medium">{p.name}</div>}
                      </button>
                    )
                  })}
                </div>
              ) : <p className="text-xs text-stone-500">No beds configured in this ward yet.</p>}
            </div>
          )
        }) : <Empty text="No wards or beds available." />}
      </Card>}

      {tab === 'Admissions' && <Card><Table rows={db.admissions} empty="No admissions found." onRowClick={(r) => setSel(r.id)} columns={[{ label: 'IP No', key: 'id' }, { label: 'Patient', key: 'patientName' }, { label: 'Bed', render: (r) => db.beds.find((b) => b.id === r.bedId)?.label }, { label: 'Doctor', key: 'doctor' }, { label: 'Admitted', key: 'admittedOn' }, { label: 'Advance', render: (r) => inr(r.advance) }, { label: 'Status', render: (r) => <Badge>{r.status}</Badge> }]} /></Card>}

      {tab === 'Admit patient' && <Card title="Inpatient admission">{['nurse'].includes(user.role) ? <Empty text="Admissions are handled by reception, doctors or admin." /> : <AdmitForm onDone={() => setTab('Admissions')} />}</Card>}

      {tab === 'Wards & rooms' && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Wards" actions={canManage && <button className="btn-primary btn-sm" onClick={() => setWardModal({ open: true, item: null })}>+ Add New Ward</button>}>
              <Table rows={wards} empty="No wards available." columns={[
                { label: 'Code', key: 'code' },
                { label: 'Ward', key: 'name' },
                { label: 'Type', key: 'type' },
                { label: 'Floor', key: 'floor' },
                { label: 'Beds', render: (w) => `${db.beds.filter((b) => b.wardId === w.id && b.status === 'Occupied').length}/${db.beds.filter((b) => b.wardId === w.id).length}` },
                { label: 'Status', render: (w) => <Badge>{w.status || 'Active'}</Badge> },
                { label: 'Actions', render: (w) => (
                  <div className="flex gap-1">
                    <button className="btn-outline btn-sm" onClick={() => setViewItem({ kind: 'ward', item: w })}>View</button>
                    {canManage && <button className="btn-outline btn-sm" onClick={() => setWardModal({ open: true, item: w })}>Edit</button>}
                    {canManage && <button className="btn-outline btn-sm text-red-700" onClick={() => setDelItem({ kind: 'ward', item: w })}>Delete</button>}
                  </div>
                ) },
              ]} />
            </Card>

            <Card title="Rooms" actions={canManage && <button className="btn-primary btn-sm" disabled={!wards.length} onClick={() => setRoomModal({ open: true, item: null })}>+ Add Room</button>}>
              <Table rows={rooms} empty="No rooms available." columns={[
                { label: 'Room', render: (r) => r.roomNumber || r.id },
                { label: 'Type', key: 'type' },
                { label: 'Ward', render: (r) => wards.find((w) => w.id === r.wardId)?.name || '—' },
                { label: 'Beds', render: (r) => r.bedCount ?? db.beds.filter((b) => b.roomId === r.id).length },
                { label: 'Actions', render: (r) => (
                  <div className="flex gap-1">
                    <button className="btn-outline btn-sm" onClick={() => setViewItem({ kind: 'room', item: r })}>View</button>
                    {canManage && <button className="btn-outline btn-sm" onClick={() => setRoomModal({ open: true, item: r })}>Edit</button>}
                    {canManage && <button className="btn-outline btn-sm text-red-700" onClick={() => setDelItem({ kind: 'room', item: r })}>Delete</button>}
                  </div>
                ) },
              ]} />
            </Card>
          </div>

          <Card title="Beds" actions={canManage && <button className="btn-primary btn-sm" disabled={!wards.length || !rooms.length} onClick={() => setBedModal({ open: true, item: null })}>+ Add Bed</button>}>
            <Table rows={db.beds} empty="No beds available." columns={[
              { label: 'Bed No.', key: 'label' },
              { label: 'Room', render: (b) => b.roomNumber || rooms.find((r) => r.id === b.roomId)?.roomNumber || '—' },
              { label: 'Ward', render: (b) => b.ward || wards.find((w) => w.id === b.wardId)?.name || '—' },
              { label: 'Type', render: (b) => b.type || 'Standard' },
              { label: 'Status', render: (b) => <Badge>{b.status}</Badge> },
              { label: 'Actions', render: (b) => (
                <div className="flex gap-1">
                  <button className="btn-outline btn-sm" onClick={() => setViewItem({ kind: 'bed', item: b })}>View</button>
                  {canManage && <button className="btn-outline btn-sm" onClick={() => setBedModal({ open: true, item: b })}>Edit</button>}
                  {canManage && <button className="btn-outline btn-sm text-red-700" onClick={() => setDelItem({ kind: 'bed', item: b })}>Delete</button>}
                </div>
              ) },
            ]} />
          </Card>
        </div>
      )}

      {ad && <AdmissionDetail ad={ad} onClose={() => setSel(null)} />}
      <Modal open={!!bedSel} title={`Bed ${bedSel?.label}`} onClose={() => setBedSel(null)}>
        <p className="mb-3 text-sm">Current status: <Badge>{bedSel?.status}</Badge></p>
        <div className="flex flex-wrap gap-2">
          {['Available', 'Cleaning', 'Maintenance'].filter((s) => s !== bedSel?.status).map((s) => (
            <button key={s} className="btn-outline" onClick={() => { actions.setBedStatus(bedSel.id, s); setBedSel(null) }}>Mark {s}</button>
          ))}
          {bedSel?.status === 'Available' && <button className="btn-primary" onClick={() => { setBedSel(null); setTab('Admit patient') }}>Admit here</button>}
        </div>
      </Modal>

      {wardModal.open && <WardForm open ward={wardModal.item} onClose={() => setWardModal({ open: false, item: null })} />}
      {roomModal.open && <RoomForm open room={roomModal.item} onClose={() => setRoomModal({ open: false, item: null })} />}
      {bedModal.open && <BedForm open bed={bedModal.item} onClose={() => setBedModal({ open: false, item: null })} />}

      <Modal open={!!viewItem} title={viewItem ? `${viewItem.kind[0].toUpperCase() + viewItem.kind.slice(1)} details` : ''} onClose={() => setViewItem(null)}>
        {viewItem?.kind === 'ward' && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {[['Ward Name', viewItem.item.name], ['Ward Code', viewItem.item.code || '—'], ['Ward Type', viewItem.item.type], ['Department', viewItem.item.dept || '—'], ['Floor', viewItem.item.floor || '—'], ['Status', viewItem.item.status || 'Active'], ['Daily Charge', inr(viewItem.item.charge)], ['Total Beds', db.beds.filter((b) => b.wardId === viewItem.item.id).length], ['Description', viewItem.item.description || '—']].map(([k, v]) => <div key={k}><dt className="text-xs text-stone-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
        )}
        {viewItem?.kind === 'room' && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {[['Room Number', viewItem.item.roomNumber || viewItem.item.id], ['Room Type', viewItem.item.type], ['Ward', wards.find((w) => w.id === viewItem.item.wardId)?.name || '—'], ['Configured Beds', viewItem.item.bedCount ?? 0], ['Created Beds', db.beds.filter((b) => b.roomId === viewItem.item.id).length], ['Daily Tariff', inr(viewItem.item.tariff)]].map(([k, v]) => <div key={k}><dt className="text-xs text-stone-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
        )}
        {viewItem?.kind === 'bed' && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            {[['Bed Number', viewItem.item.label], ['Room', viewItem.item.roomNumber || '—'], ['Ward', viewItem.item.ward || '—'], ['Bed Type', viewItem.item.type || 'Standard'], ['Status', viewItem.item.status], ['Patient', db.patients.find((p) => p.id === viewItem.item.patientId)?.name || 'Unoccupied']].map(([k, v]) => <div key={k}><dt className="text-xs text-stone-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
        )}
      </Modal>

      <Confirm
        open={!!delItem}
        danger
        title={`Delete ${delItem?.kind}?`}
        message={delItem?.kind === 'ward' ? `Delete ward "${delItem.item.name}" and its rooms/beds?` : delItem?.kind === 'room' ? `Delete room "${delItem.item.roomNumber || delItem.item.id}" and its beds?` : `Delete bed "${delItem?.item.label}"?`}
        confirmLabel="Delete"
        onClose={() => setDelItem(null)}
        onConfirm={handleDelete}
      />
    </>
  )
}
