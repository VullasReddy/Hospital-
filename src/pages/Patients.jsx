import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useStore } from '../store/store'
import { PageHeader, Card, Table, Badge, Pager, Modal, Field, Input, Select, Textarea, useForm, useAction, DemoNote, Tabs, QrBox, PrintButton, Letterhead, Empty } from '../components/ui'

const listSplit = (s) => (Array.isArray(s) ? s : String(s || '').split(',').map((x) => x.trim()).filter(Boolean))

export function PatientForm({ open, onClose, patient }) {
  const { actions } = useStore(); const nav = useNavigate(); const [run, busy] = useAction()
  const init = patient ? { ...patient, allergies: patient.allergies.join(', '), chronic: patient.chronic.join(', '), surgeries: patient.surgeries.join(', '), medications: patient.medications.join(', ') } : { name: '', gender: '', age: '', blood: '', phone: '', address: '', emergencyContact: '', aadhaarLast4: '', abha: '', insurance: '', allergies: '', chronic: '', surgeries: '', medications: '', family: '' }
  const f = useForm(init, (v) => { const e = {}; if (!v.name?.trim()) e.name = 'Name is required'; if (!v.gender) e.gender = 'Select gender'; if (!v.age || v.age < 0 || v.age > 120) e.age = 'Enter a valid age'; if (!/^\d{10}$/.test(String(v.phone).replace(/\s/g, ''))) e.phone = 'Enter a 10-digit mobile number'; if (v.aadhaarLast4 && !/^\d{4}$/.test(v.aadhaarLast4)) e.aadhaarLast4 = 'Only the last 4 digits are stored'; return e })
  const save = async () => {
    if (!f.check()) return
    const v = { ...f.values, age: Number(f.values.age), allergies: listSplit(f.values.allergies), chronic: listSplit(f.values.chronic), surgeries: listSplit(f.values.surgeries), medications: listSplit(f.values.medications) }
    if (patient) { await run(() => actions.updatePatient(patient.id, v), 'Patient updated'); onClose() }
    else { const id = await run(() => actions.registerPatient(v), 'Patient registered'); onClose(); nav(`/patients/${id}`) }
  }
  return (
    <Modal open={open} onClose={onClose} wide title={patient ? `Edit ${patient.id}` : 'Register new patient'} footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save patient'}</button></>}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Full name *" error={f.errors.name} className="sm:col-span-2"><Input {...f.bind('name')} /></Field>
        <Field label="Gender *" error={f.errors.gender}><Select placeholder="Select" options={[{ value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }, { value: 'O', label: 'Other' }]} {...f.bind('gender')} /></Field>
        <Field label="Age *" error={f.errors.age}><Input type="number" min="0" {...f.bind('age')} /></Field>
        <Field label="Blood group"><Select placeholder="Unknown" options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']} {...f.bind('blood')} /></Field>
        <Field label="Mobile *" error={f.errors.phone}><Input inputMode="numeric" {...f.bind('phone')} /></Field>
        <Field label="Address" className="sm:col-span-3"><Input {...f.bind('address')} /></Field>
        <Field label="Emergency contact"><Input {...f.bind('emergencyContact')} /></Field>
        <Field label="Insurance (optional)"><Input {...f.bind('insurance')} /></Field>
        <Field label="Aadhaar – last 4 digits (optional)" error={f.errors.aadhaarLast4}><Input maxLength={4} inputMode="numeric" {...f.bind('aadhaarLast4')} /></Field>
        <Field label="ABHA ID (optional)"><Input {...f.bind('abha')} /></Field>
        <Field label="Allergies (comma separated)" className="sm:col-span-2"><Input {...f.bind('allergies')} /></Field>
        <Field label="Chronic conditions"><Input {...f.bind('chronic')} /></Field>
        <Field label="Past surgeries"><Input {...f.bind('surgeries')} /></Field>
        <Field label="Current medications"><Input {...f.bind('medications')} /></Field>
        <Field label="Family history" className="sm:col-span-3"><Input {...f.bind('family')} /></Field>
      </div>
      <p className="mt-3 text-xs text-stone-500">Photo upload needs a backend file endpoint. Only the last 4 Aadhaar digits are collected to limit sensitive data.</p>
    </Modal>
  )
}

export function EmergencyForm({ open, onClose }) {
  const { actions } = useStore(); const nav = useNavigate(); const [run, busy] = useAction()
  const f = useForm({ name: '', age: '', gender: '', condition: '' }, (v) => ({ ...(v.name ? {} : { name: 'Name or "Unknown" required' }), ...(v.condition ? {} : { condition: 'Describe the condition' }) }))
  const save = async () => { if (!f.check()) return; const id = await run(() => actions.registerPatient({ name: f.values.name, age: Number(f.values.age) || '', gender: f.values.gender, phone: '', blood: '', condition: f.values.condition, status: 'Emergency' }, true), 'Emergency patient registered'); f.reset(); onClose(); nav(`/patients/${id}`) }
  return (
    <Modal open={open} onClose={onClose} title="🚨 Emergency registration" footer={<><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-danger" disabled={busy} onClick={save}>Register now</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name *" error={f.errors.name} className="sm:col-span-2"><Input placeholder='Use "Unknown male" if not known' {...f.bind('name')} /></Field>
        <Field label="Approx. age"><Input type="number" {...f.bind('age')} /></Field>
        <Field label="Gender"><Select placeholder="Unknown" options={[{ value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }]} {...f.bind('gender')} /></Field>
        <Field label="Condition *" error={f.errors.condition} className="sm:col-span-2"><Textarea {...f.bind('condition')} /></Field>
      </div>
      <p className="mt-2 text-xs text-stone-500">Full details can be completed later from the patient profile.</p>
    </Modal>
  )
}

export default function Patients() {
  const { db, user } = useStore(); const nav = useNavigate(); const [sp] = useSearchParams()
  const [q, setQ] = useState(sp.get('q') || ''); const [status, setStatus] = useState(''); const [gender, setGender] = useState(''); const [page, setPage] = useState(1)
  const [form, setForm] = useState(false); const [em, setEm] = useState(false)
  const canRegister = ['super_admin', 'hospital_admin', 'receptionist'].includes(user.role)
  const rows = useMemo(() => db.patients.filter((p) => (!q || `${p.name} ${p.id} ${p.phone}`.toLowerCase().includes(q.toLowerCase())) && (!status || p.status === status) && (!gender || p.gender === gender)), [db.patients, q, status, gender])
  const size = 8; const pageRows = rows.slice((page - 1) * size, page * size)
  return (
    <>
      <PageHeader title="Patient Management" subtitle={`${db.patients.length} registered patients`} actions={canRegister && <><button className="btn-danger" onClick={() => setEm(true)}>🚨 Emergency</button><button className="btn-primary" onClick={() => setForm(true)}>+ Register patient</button></>} />
      <DemoNote />
      <Card>
        <div className="mb-3 grid gap-2 sm:grid-cols-4">
          <label className="sm:col-span-2"><span className="sr-only">Search</span><input className="input" placeholder="Search by name, patient ID or phone" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} /></label>
          <Select aria-label="Status filter" placeholder="All statuses" options={['Active', 'Admitted', 'Emergency']} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} />
          <Select aria-label="Gender filter" placeholder="All genders" options={[{ value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }]} value={gender} onChange={(e) => { setGender(e.target.value); setPage(1) }} />
        </div>
        <Table rows={pageRows} empty={db.patients.length ? 'No patients match your search.' : 'No patients found.'} onRowClick={(r) => nav(`/patients/${r.id}`)} columns={[
          { label: 'Patient ID', render: (r) => <Link className="font-mono text-brand-700 underline" to={`/patients/${r.id}`} onClick={(e) => e.stopPropagation()}>{r.id}</Link> },
          { label: 'Name', render: (r) => <span className="font-medium">{r.name}</span> }, { label: 'Age/Sex', render: (r) => `${r.age || '?'} / ${r.gender || '?'}` },
          { label: 'Blood', key: 'blood' }, { label: 'Phone', key: 'phone' }, { label: 'Registered', key: 'registeredOn' },
          { label: 'Status', render: (r) => <Badge>{r.emergency ? 'Emergency' : r.status}</Badge> },
        ]} />
        <Pager page={page} total={rows.length} size={size} onPage={setPage} />
      </Card>
      {form && <PatientForm open onClose={() => setForm(false)} />}
      <EmergencyForm open={em} onClose={() => setEm(false)} />
    </>
  )
}

export function PatientProfile() {
  const { id } = useParams(); const { db, user, labTests } = useStore(); const { actions, toast } = useStore()
  const p = db.patients.find((x) => x.id === id); const [tab, setTab] = useState('Overview'); const [edit, setEdit] = useState(false); const [docName, setDocName] = useState('')
  if (!p) return <Empty text={`Patient ${id} not found.`} />
  const visits = db.visits.filter((v) => v.patientId === id); const labs = db.labOrders.filter((o) => o.patientId === id); const rx = db.prescriptions.filter((r) => r.patientId === id)
  const adm = db.admissions.filter((a) => a.patientId === id); const docs = db.documents.filter((d) => d.patientId === id)
  const timeline = [...visits.map((v) => ({ date: v.date, title: `${v.type} visit · ${v.doctor}`, text: `${v.diagnosis}${v.notes ? ' — ' + v.notes : ''}` })), ...labs.map((o) => ({ date: o.date, title: `Lab: ${labTests.find((t) => t.code === o.test)?.name}`, text: `${o.status} · ${o.approval}` })), ...rx.map((r) => ({ date: r.date, title: `Prescription ${r.id}`, text: r.items.map((i) => i.name).join(', ') })), ...adm.map((a) => ({ date: a.admittedOn, title: `Admission ${a.id}`, text: `${a.reason} · ${a.status}` }))].sort((a, b) => b.date.localeCompare(a.date))
  const canEdit = ['super_admin', 'hospital_admin', 'receptionist', 'doctor'].includes(user.role)
  return (
    <>
      <PageHeader title={p.name} subtitle={<span className="font-mono">{p.id}</span>} actions={<><Link className="btn-outline" to="/patients">← All patients</Link>{canEdit && <button className="btn-primary" onClick={() => setEdit(true)}>{p.emergency ? 'Complete details' : 'Edit'}</button>}</>} />
      {p.emergency && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">Emergency registration — condition: {p.condition}. Please complete full details.</div>}
      <Tabs tabs={['Overview', 'Medical history', 'Visit timeline', 'Documents', 'EHR (print)', 'Patient card']} value={tab} onChange={setTab} />
      {tab === 'Overview' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card title="Personal information" className="lg:col-span-2">
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {[['Age / Gender', `${p.age} / ${p.gender}`], ['Blood group', p.blood || '—'], ['Mobile', p.phone || '—'], ['Address', p.address || '—'], ['Emergency contact', p.emergencyContact || '—'], ['Insurance', p.insurance || '—'], ['Aadhaar', p.aadhaarLast4 ? `XXXX-XXXX-${p.aadhaarLast4}` : 'Not provided'], ['ABHA ID', p.abha || 'Not provided'], ['Registered on', p.registeredOn], ['Status', <Badge key="s">{p.status}</Badge>]].map(([k, v]) => <div key={k}><dt className="text-xs text-stone-500">{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </Card>
          <Card title="Clinical snapshot">
            <div className="text-sm"><div className="text-xs text-stone-500">Allergies</div><div className="mb-2 flex flex-wrap gap-1">{p.allergies.length ? p.allergies.map((a) => <Badge key={a} color="red">{a}</Badge>) : 'None recorded'}</div><div className="text-xs text-stone-500">Chronic conditions</div><div className="mb-2">{p.chronic.join(', ') || 'None'}</div><div className="text-xs text-stone-500">Current medications</div><div>{p.medications.join(', ') || 'None'}</div></div>
            <div className="mt-3 flex flex-wrap gap-2"><Link className="btn-outline btn-sm" to={`/appointments?patient=${p.id}`}>Book appointment</Link><Link className="btn-outline btn-sm" to={`/ipd?admit=${p.id}`}>Admit to IPD</Link><Link className="btn-outline btn-sm" to={`/billing?patient=${p.id}`}>Bills</Link></div>
          </Card>
        </div>
      )}
      {tab === 'Medical history' && <Card><dl className="grid gap-4 text-sm sm:grid-cols-2">{[['Allergies', p.allergies], ['Chronic conditions', p.chronic], ['Past surgeries', p.surgeries], ['Current medications', p.medications]].map(([k, v]) => <div key={k}><dt className="font-medium text-brand-900">{k}</dt><dd>{v.length ? <ul className="list-disc pl-5">{v.map((x) => <li key={x}>{x}</li>)}</ul> : <span className="text-stone-500">None recorded</span>}</dd></div>)}<div className="sm:col-span-2"><dt className="font-medium text-brand-900">Family history</dt><dd>{p.family || '—'}</dd></div></dl></Card>}
      {tab === 'Visit timeline' && <Card>{timeline.length ? <ol className="relative border-l-2 border-brand-200 pl-5">{timeline.map((t, i) => <li key={i} className="mb-4"><span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full bg-brand-500" /><div className="text-xs text-stone-500">{t.date}</div><div className="font-medium">{t.title}</div><div className="text-sm text-stone-600">{t.text}</div></li>)}</ol> : <Empty text="No previous visits." />}</Card>}
      {tab === 'Documents' && <Card title="Documents" actions={<form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!docName) return; actions.addDocument(id, docName); setDocName(''); toast('Document added (metadata only in demo)') }}><label className="sr-only" htmlFor="doc">Choose file</label><input id="doc" type="file" className="text-sm" onChange={(e) => setDocName(e.target.files[0]?.name || '')} /><button className="btn-primary btn-sm" disabled={!docName}>Upload</button></form>}><Table rows={docs} rowKey="name" empty="No documents uploaded." columns={[{ label: 'File', key: 'name' }, { label: 'Date', key: 'date' }]} /><p className="mt-2 text-xs text-stone-500">File storage requires a backend upload endpoint; demo mode only lists file names.</p></Card>}
      {tab === 'EHR (print)' && (
        <div className="card print-area p-6"><div className="no-print mb-3 flex justify-end"><PrintButton /></div><Letterhead title="Electronic Health Record" />
          <div className="mb-3 grid gap-2 text-sm sm:grid-cols-3"><div><b>Patient:</b> {p.name}</div><div><b>ID:</b> {p.id}</div><div><b>Age/Sex:</b> {p.age}/{p.gender}</div><div><b>Blood:</b> {p.blood || '—'}</div><div><b>Allergies:</b> {p.allergies.join(', ') || 'None'}</div><div><b>Chronic:</b> {p.chronic.join(', ') || 'None'}</div></div>
          <h3 className="mt-4 font-semibold">Visits</h3><Table rows={visits} columns={[{ label: 'Date', key: 'date' }, { label: 'Type', key: 'type' }, { label: 'Doctor', key: 'doctor' }, { label: 'Diagnosis', key: 'diagnosis' }, { label: 'Notes', key: 'notes' }]} empty="No visits" />
          <h3 className="mt-4 font-semibold">Prescriptions</h3><Table rows={rx} columns={[{ label: 'Date', key: 'date' }, { label: 'Doctor', key: 'doctor' }, { label: 'Medicines', render: (r) => r.items.map((i) => `${i.name} (${i.dose} × ${i.days}d)`).join('; ') }]} empty="None" />
          <h3 className="mt-4 font-semibold">Lab reports</h3><Table rows={labs} columns={[{ label: 'Date', key: 'date' }, { label: 'Test', key: 'test' }, { label: 'Status', key: 'status' }, { label: 'Results', render: (r) => Object.entries(r.results).map(([k, v]) => `${k}: ${v}`).join(', ') || '—' }]} empty="None" />
          <p className="mt-4 text-[11px] text-stone-400">Printed from MedCare HMS demo. Sample data only.</p>
        </div>
      )}
      {tab === 'Patient card' && (
        <div className="card print-area mx-auto max-w-sm p-5"><div className="no-print mb-3 flex justify-end"><PrintButton /></div>
          <div className="rounded-xl border-2 border-brand-600 p-4"><div className="mb-2 text-center font-bold text-brand-800">✚ MedCare Hospital</div><div className="flex items-center gap-4"><QrBox value={p.id} /><div className="text-sm"><div className="font-semibold">{p.name}</div><div className="font-mono text-xs">{p.id}</div><div>{p.age} yrs · {p.gender} · {p.blood || '—'}</div><div className="text-xs text-stone-500">Emergency: {p.emergencyContact || '—'}</div></div></div></div>
          <p className="mt-2 text-center text-[11px] text-stone-400">QR is a visual placeholder; real QR encoding will come from the backend/library.</p>
        </div>
      )}
      {edit && <PatientForm open patient={p} onClose={() => setEdit(false)} />}
    </>
  )
}
