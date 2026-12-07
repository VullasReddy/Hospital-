import { useState } from 'react'
import { useStore } from '../store/store'
import { PageHeader, Card, Badge, Select, Input, Field, useAction, Modal, Confirm, Letterhead, PrintButton, inr, Table, Tabs, Barcode, DemoNote, Empty } from '../components/ui'

const FLOW = ['Pending', 'Collected', 'In process', 'Completed']
export const isAbnormal = (v, lo, hi) => v !== '' && v != null && (Number(v) < lo || Number(v) > hi)

export function LabReport({ order, open, onClose }) {
  const { labTests, db } = useStore(); if (!order) return null
  const t = labTests.find((x) => x.code === order.test); const p = db.patients.find((x) => x.id === order.patientId)
  return (
    <Modal open={open} onClose={onClose} wide title="Lab report" footer={<PrintButton />}>
      <div className="print-area text-sm"><Letterhead title="Laboratory Report" />
        <div className="mb-3 grid gap-1 sm:grid-cols-2"><div><b>Patient:</b> {order.patientName} ({order.patientId})</div><div><b>Age/Sex:</b> {p?.age}/{p?.gender}</div><div><b>Referred by:</b> {order.orderedBy}</div><div><b>Sample:</b> {t.sample} · {order.collectedAt || '—'}</div><div><b>Order:</b> {order.id}</div><div><b>Status:</b> {order.approval === 'Approved' ? `Approved by ${order.approvedBy}` : 'NOT APPROVED – preview only'}</div></div>
        <h3 className="mb-1 font-semibold">{t.name}</h3>
        <Table rowKey="0" rows={t.params} columns={[{ label: 'Parameter', render: (r) => r[0] }, { label: 'Result', render: (r) => { const v = order.results[r[0]]; return <b className={isAbnormal(v, r[2], r[3]) ? 'text-red-600' : ''}>{v ?? '—'}{isAbnormal(v, r[2], r[3]) ? (Number(v) > r[3] ? ' H' : ' L') : ''}</b> } }, { label: 'Unit', render: (r) => r[1] }, { label: 'Normal range', render: (r) => `${r[2]} – ${r[3]}` }]} />
        <div className="mt-8 text-right">Pathologist: ____________________</div>
      </div>
    </Modal>
  )
}

function ResultEntry({ order, onClose }) {
  const { labTests, actions } = useStore(); const t = labTests.find((x) => x.code === order.test)
  const [vals, setVals] = useState(order.results || {}); const [err, setErr] = useState('')
  const save = () => { if (t.params.some((p) => vals[p[0]] === '' || vals[p[0]] == null || isNaN(Number(vals[p[0]])))) return setErr('Enter a numeric value for every parameter.'); actions.advanceLab(order.id, { results: Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, Number(v)])), status: 'Completed', approval: 'Pending' }); onClose() }
  return (
    <Modal open title={`Enter results · ${t.name}`} onClose={onClose} footer={<button className="btn-primary" onClick={save}>Save & mark completed</button>}>
      <div className="space-y-3">{t.params.map(([name, unit, lo, hi]) => { const ab = isAbnormal(vals[name], lo, hi); return <Field key={name} label={`${name} (${unit || '—'}) · normal ${lo}–${hi}`} error={ab ? 'Abnormal value' : ''}><input className={`input ${ab ? 'border-red-400 bg-red-50' : ''}`} inputMode="decimal" value={vals[name] ?? ''} onChange={(e) => setVals({ ...vals, [name]: e.target.value })} /></Field> })}</div>
      {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
    </Modal>
  )
}

export default function Lab() {
  const { db, labTests, actions, user, doctors } = useStore(); const [run] = useAction()
  const [tab, setTab] = useState('Worklist'); const [status, setStatus] = useState(''); const [entry, setEntry] = useState(null); const [report, setReport] = useState(null); const [approve, setApprove] = useState(null)
  const [order, setOrder] = useState({ patientId: '', test: '', orderedBy: user.role === 'doctor' ? user.name : '' })
  const canApprove = ['doctor', 'super_admin'].includes(user.role); const canProcess = ['lab_technician', 'super_admin', 'hospital_admin'].includes(user.role)
  const rows = db.labOrders.filter((o) => !status || o.status === status)
  const next = (o) => {
    const i = FLOW.indexOf(o.status)
    if (o.status === 'Pending') return actions.advanceLab(o.id, { status: 'Collected', barcode: `26${o.id.slice(1)}${o.test.slice(0, 3)}`, collectedAt: new Date().toLocaleString('en-IN') })
    if (o.status === 'Collected') return actions.advanceLab(o.id, { status: FLOW[i + 1] })
    if (o.status === 'In process') return setEntry(o)
  }
  return (
    <>
      <PageHeader title="Laboratory" subtitle="Orders, samples, results and approvals" />
      <DemoNote />
      <Tabs tabs={['Worklist', 'New order', 'Test catalogue']} value={tab} onChange={setTab} />
      {tab === 'Worklist' && <Card actions={<Select aria-label="Status" placeholder="All statuses" options={FLOW} value={status} onChange={(e) => setStatus(e.target.value)} />} title={<span className="flex flex-wrap gap-2 text-sm font-normal">{FLOW.map((s) => <Badge key={s}>{`${s}: ${db.labOrders.filter((o) => o.status === s).length}`}</Badge>)}</span>}>
        <Table rows={rows} empty="No lab orders found." columns={[
          { label: 'Order', key: 'id' }, { label: 'Patient', key: 'patientName' }, { label: 'Test', render: (r) => labTests.find((t) => t.code === r.test)?.name }, { label: 'Source', key: 'source' }, { label: 'Ordered by', key: 'orderedBy' },
          { label: 'Sample', render: (r) => (r.barcode ? <Barcode value={r.barcode} /> : <span className="text-xs text-stone-400">Not collected</span>) },
          { label: 'Status', render: (r) => <Badge>{r.status}</Badge> }, { label: 'Approval', render: (r) => <Badge>{r.approval}</Badge> },
          { label: 'Actions', render: (r) => <div className="flex flex-wrap gap-1">
            {canProcess && r.status !== 'Completed' && <button className="btn-primary btn-sm" onClick={() => next(r)}>{r.status === 'Pending' ? 'Collect sample' : r.status === 'Collected' ? 'Start processing' : 'Enter results'}</button>}
            {canProcess && r.status === 'Completed' && r.approval !== 'Approved' && <button className="btn-outline btn-sm" onClick={() => setEntry(r)}>Edit results</button>}
            {canApprove && r.status === 'Completed' && r.approval === 'Pending' && <button className="btn-primary btn-sm" onClick={() => setApprove(r)}>Approve</button>}
            {r.status === 'Completed' && <button className="btn-outline btn-sm" onClick={() => setReport(r)}>Report</button>}</div> },
        ]} />
        {!canApprove && <p className="mt-2 text-xs text-stone-500">Approval is available to doctors/pathologists only.</p>}
      </Card>}
      {tab === 'New order' && <Card title="Laboratory test request"><form className="grid gap-3 sm:grid-cols-3" onSubmit={async (e) => { e.preventDefault(); const p = db.patients.find((x) => x.id === order.patientId); if (!p || !order.test || !order.orderedBy) return; await run(() => actions.createLabOrder({ ...order, patientName: p.name, source: user.role === 'doctor' ? 'OPD' : 'Lab counter' }), 'Lab order created'); setOrder({ ...order, patientId: '', test: '' }); setTab('Worklist') }}>
        <Field label="Patient *"><Select required placeholder="Select patient" options={db.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))} value={order.patientId} onChange={(e) => setOrder({ ...order, patientId: e.target.value })} /></Field>
        <Field label="Test *"><Select required placeholder="Select test" options={labTests.map((t) => ({ value: t.code, label: `${t.name} (${inr(t.price)})` }))} value={order.test} onChange={(e) => setOrder({ ...order, test: e.target.value })} /></Field>
        <Field label="Referred by *"><Select required placeholder="Select doctor" options={doctors.map((d) => d.name)} value={order.orderedBy} onChange={(e) => setOrder({ ...order, orderedBy: e.target.value })} /></Field>
        <div><button className="btn-primary">Create order</button></div></form></Card>}
      {tab === 'Test catalogue' && <Card><Table rowKey="code" rows={labTests} columns={[{ label: 'Code', key: 'code' }, { label: 'Test', key: 'name' }, { label: 'Sample', key: 'sample' }, { label: 'Price', render: (r) => inr(r.price) }, { label: 'Parameters & normal ranges', render: (r) => r.params.map((p) => `${p[0]} ${p[2]}–${p[3]} ${p[1]}`).join('; ') }]} /></Card>}
      {entry && <ResultEntry order={entry} onClose={() => setEntry(null)} />}
      <LabReport open={!!report} order={report && db.labOrders.find((o) => o.id === report.id)} onClose={() => setReport(null)} />
      <Confirm open={!!approve} title="Approve report?" message={`Approving ${approve?.id} releases it to the patient portal and queues a demo notification.`} confirmLabel="Approve & release" onClose={() => setApprove(null)} onConfirm={async () => { await run(() => actions.approveLab(approve.id), 'Report approved'); setApprove(null) }} />
    </>
  )
}
