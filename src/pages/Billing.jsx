import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useStore } from '../store/store'
import { PageHeader, Card, Badge, Select, Input, Field, useAction, Modal, Confirm, Letterhead, PrintButton, inr, Table, Tabs, DemoNote, Empty, Stat } from '../components/ui'
import { invoiceTotals } from './Dashboard'

export function InvoiceView({ inv, open, onClose, allowPay = true }) {
  const { actions, user } = useStore(); const [run, busy] = useAction()
  const [pay, setPay] = useState({ method: 'Cash', amount: '', ref: '' }); const [confirm, setConfirm] = useState(false); const [err, setErr] = useState('')
  if (!inv) return null
  const t = invoiceTotals(inv)
  const canPay = allowPay && ['super_admin', 'hospital_admin', 'accountant', 'receptionist'].includes(user.role) && t.due > 0
  return (
    <Modal open={open} onClose={onClose} wide title={`Invoice ${inv.id}`} footer={<PrintButton />}>
      <div className="print-area text-sm"><Letterhead title="Tax Invoice" />
        <div className="mb-3 grid gap-1 sm:grid-cols-2"><div><b>Patient:</b> {inv.patientName} ({inv.patientId})</div><div><b>Date:</b> {inv.date}</div><div><b>Type:</b> {inv.type} · Ref {inv.ref}</div><div><b>Status:</b> <Badge>{t.status}</Badge></div></div>
        <Table rowKey="desc" rows={inv.items} columns={[{ label: 'Description', key: 'desc' }, { label: 'Qty', key: 'qty' }, { label: 'Rate', render: (r) => inr(r.rate) }, { label: 'GST', render: (r) => `${r.gst || 0}%` }, { label: 'Amount', render: (r) => inr(r.qty * r.rate * (1 + (r.gst || 0) / 100)) }]} />
        <dl className="ml-auto mt-3 w-full max-w-xs space-y-1">{[['Sub-total', t.sub], ['GST', t.tax], ['Discount', -(inv.discount || 0)], ['Total', t.total], ['Advance / deposit adjusted', -(inv.deposit || 0)], ['Insurance (settled)', -(inv.insurance?.status === 'Settled' ? inv.insurance.amount : 0)], ['Paid', -t.paid]].map(([k, v]) => <div key={k} className="flex justify-between"><dt>{k}</dt><dd>{inr(v)}</dd></div>)}<div className="flex justify-between border-t border-brand-200 pt-1 text-base font-bold"><dt>Balance due</dt><dd>{inr(t.due)}</dd></div></dl>
        {inv.insurance && <p className="mt-2"><b>Insurance/TPA:</b> {inv.insurance.tpa} · {inv.insurance.status} · {inr(inv.insurance.amount)}</p>}
        {inv.payments.length > 0 && <><h3 className="mt-3 font-semibold">Receipts</h3><Table rowKey="ref" rows={inv.payments} columns={[{ label: 'Date', key: 'at' }, { label: 'Method', key: 'method' }, { label: 'Reference', key: 'ref' }, { label: 'Amount', render: (p) => inr(p.amount) }]} /></>}
      </div>
      {canPay && <div className="no-print mt-4 rounded-xl bg-brand-50 p-3"><h3 className="mb-2 font-semibold">Record payment (full or partial)</h3>
        <div className="grid gap-2 sm:grid-cols-4"><Select aria-label="Method" options={['Cash', 'Card', 'UPI', 'Online']} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })} /><Input aria-label="Amount" type="number" placeholder={`Max ${t.due}`} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /><Input aria-label="Reference" placeholder="Txn / receipt ref" value={pay.ref} onChange={(e) => setPay({ ...pay, ref: e.target.value })} /><button className="btn-primary" disabled={busy} onClick={() => { const a = Number(pay.amount); if (!a || a <= 0 || a > t.due) return setErr(`Enter an amount between 1 and ${t.due}`); setErr(''); setConfirm(true) }}>Record</button></div>
        {err && <p role="alert" className="mt-1 text-xs text-red-600">{err}</p>}<p className="mt-1 text-xs text-stone-500">This only records a payment already received. No real payment is processed.</p></div>}
      <Confirm open={confirm} title="Record payment?" message={`${inr(pay.amount)} via ${pay.method} against ${inv.id}.`} onClose={() => setConfirm(false)} onConfirm={async () => { await run(() => actions.recordPayment(inv.id, { ...pay, amount: Number(pay.amount) }), 'Payment recorded'); setPay({ method: 'Cash', amount: '', ref: '' }); setConfirm(false) }} />
    </Modal>
  )
}

function NewInvoice({ onDone }) {
  const { db, actions } = useStore(); const [sp] = useSearchParams(); const [run] = useAction()
  const [pid, setPid] = useState(sp.get('patient') || ''); const [items, setItems] = useState([]); const [svc, setSvc] = useState('')
  const p = db.patients.find((x) => x.id === pid); const adm = db.admissions.find((a) => a.patientId === pid && a.status === 'Admitted')
  return (
    <div className="grid gap-3">
      <div className="grid gap-2 sm:grid-cols-3"><Field label="Patient"><Select placeholder="Select patient" options={db.patients.map((x) => ({ value: x.id, label: `${x.name} · ${x.id}` }))} value={pid} onChange={(e) => setPid(e.target.value)} /></Field>
        <Field label="Add service"><Select placeholder="Choose service" options={db.services.map((s) => ({ value: s.code, label: `${s.name} (${inr(s.price)})` }))} value={svc} onChange={(e) => setSvc(e.target.value)} /></Field>
        <div className="flex items-end"><button className="btn-outline" disabled={!svc} onClick={() => { const s = db.services.find((x) => x.code === svc); setItems([...items, { desc: s.name, qty: 1, rate: s.price, gst: s.gst }]); setSvc('') }}>Add line</button></div></div>
      {adm && <p className="text-sm text-brand-800">In-patient {adm.id}: advance {inr(adm.advance)} will be adjusted.</p>}
      <Table rowKey="desc" rows={items.map((x, i) => ({ ...x, i }))} empty="No line items yet." columns={[{ label: 'Item', key: 'desc' }, { label: 'Qty', render: (r) => <input aria-label="Quantity" className="input w-20" type="number" min="1" value={r.qty} onChange={(e) => setItems(items.map((x, j) => (j === r.i ? { ...x, qty: Number(e.target.value) } : x)))} /> }, { label: 'Rate', render: (r) => inr(r.rate) }, { label: 'Amount', render: (r) => inr(r.qty * r.rate) }, { label: '', render: (r) => <button className="btn-outline btn-sm" aria-label="Remove" onClick={() => setItems(items.filter((_, j) => j !== r.i))}>✕</button> }]} />
      <div><button className="btn-primary" disabled={!p || !items.length} onClick={async () => { await run(() => actions.createInvoice({ patientId: p.id, patientName: p.name, type: adm ? 'IPD' : 'OPD', ref: adm?.id || 'Counter', items, deposit: adm?.advance || 0, insurance: null }), 'Invoice generated'); onDone() }}>Generate invoice</button></div>
    </div>
  )
}

export default function Billing() {
  const { db, actions, user, TODAY } = useStore(); const [sp] = useSearchParams(); const [run] = useAction()
  const [tab, setTab] = useState(sp.get('patient') ? 'New invoice' : 'Invoices'); const [view, setView] = useState(null); const [status, setStatus] = useState(''); const [q, setQ] = useState(sp.get('patient') || '')
  const [adj, setAdj] = useState(null); const [svc, setSvc] = useState(null); const [decide, setDecide] = useState(null)
  const isApprover = ['super_admin', 'hospital_admin', 'accountant'].includes(user.role)
  const rows = db.invoices.map((i) => ({ ...i, t: invoiceTotals(i) })).filter((i) => (!status || i.t.status === status) && (!q || `${i.patientName} ${i.patientId} ${i.id}`.toLowerCase().includes(q.toLowerCase())))
  const todayCollection = db.invoices.flatMap((i) => i.payments).filter((p) => p.at === TODAY)
  const byMethod = ['Cash', 'Card', 'UPI', 'Online'].map((m) => [m, todayCollection.filter((p) => p.method === m).reduce((s, p) => s + Number(p.amount), 0)])
  const outstanding = db.invoices.reduce((s, i) => s + invoiceTotals(i).due, 0)
  return (
    <>
      <PageHeader title="Billing & Finance" subtitle="Invoices, payments, insurance and approvals" />
      <DemoNote>Demo billing — payments are recorded for display only; no money is charged or transferred.</DemoNote>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4"><Stat icon="💵" label="Collected today" value={inr(todayCollection.reduce((s, p) => s + Number(p.amount), 0))} /><Stat icon="📄" label="Invoices" value={db.invoices.length} /><Stat icon="⏳" label="Outstanding dues" value={inr(outstanding)} /><Stat icon="🛡" label="Open insurance claims" value={db.invoices.filter((i) => i.insurance && i.insurance.status !== 'Settled').length} /></div>
      <Tabs tabs={['Invoices', 'New invoice', 'Insurance / TPA', 'Discounts & refunds', 'Tariff master', 'Collections']} value={tab} onChange={setTab} />
      {tab === 'Invoices' && <Card><div className="mb-3 grid gap-2 sm:grid-cols-3"><input className="input sm:col-span-2" aria-label="Search invoices" placeholder="Search patient or invoice" value={q} onChange={(e) => setQ(e.target.value)} /><Select aria-label="Status" placeholder="All" options={['Paid', 'Partially paid', 'Unpaid']} value={status} onChange={(e) => setStatus(e.target.value)} /></div>
        <Table rows={rows} empty="No invoices available." onRowClick={(r) => setView(r.id)} columns={[{ label: 'Invoice', key: 'id' }, { label: 'Date', key: 'date' }, { label: 'Patient', key: 'patientName' }, { label: 'Type', key: 'type' }, { label: 'Total', render: (r) => inr(r.t.total) }, { label: 'Paid', render: (r) => inr(r.t.paid + (r.deposit || 0)) }, { label: 'Due', render: (r) => <b>{inr(r.t.due)}</b> }, { label: 'Status', render: (r) => <Badge>{r.t.status}</Badge> }]} /></Card>}
      {tab === 'New invoice' && <Card title="Unified patient billing"><NewInvoice onDone={() => setTab('Invoices')} /></Card>}
      {tab === 'Insurance / TPA' && <Card><Table rows={db.invoices.filter((i) => i.insurance)} empty="No insurance claims." columns={[{ label: 'Invoice', key: 'id' }, { label: 'Patient', key: 'patientName' }, { label: 'TPA', render: (i) => i.insurance.tpa }, { label: 'Claim amount', render: (i) => inr(i.insurance.amount) }, { label: 'Status', render: (i) => <Badge>{i.insurance.status}</Badge> }, { label: 'Update', render: (i) => isApprover && <Select aria-label="Claim status" options={['Pre-auth requested', 'Pre-auth approved', 'Claim submitted', 'Settled', 'Rejected']} value={i.insurance.status} onChange={(e) => actions.setClaimStatus(i.id, e.target.value)} /> }]} /></Card>}
      {tab === 'Discounts & refunds' && <Card actions={<button className="btn-primary btn-sm" onClick={() => setAdj({ type: 'Discount', invoiceId: '', amount: '', reason: '' })}>+ Request</button>}><Table rows={db.adjustments} empty="No discount or refund requests." columns={[{ label: 'ID', key: 'id' }, { label: 'Type', key: 'type' }, { label: 'Invoice', key: 'invoiceId' }, { label: 'Amount', render: (a) => inr(a.amount) }, { label: 'Reason', key: 'reason' }, { label: 'Requested by', key: 'requestedBy' }, { label: 'Status', render: (a) => <Badge>{a.status}</Badge> }, { label: '', render: (a) => isApprover && a.status === 'Pending approval' && <div className="flex gap-1"><button className="btn-primary btn-sm" onClick={() => setDecide({ a, status: 'Approved' })}>Approve</button><button className="btn-outline btn-sm" onClick={() => setDecide({ a, status: 'Rejected' })}>Reject</button></div> }]} /><p className="mt-2 text-xs text-stone-500">Every decision is written to the audit log. Refund approvals do not move money.</p></Card>}
      {tab === 'Tariff master' && <Card actions={isApprover && <button className="btn-primary btn-sm" onClick={() => setSvc({ code: '', name: '', category: 'Procedure', price: '', gst: 0 })}>+ Service</button>}><Table rowKey="code" rows={db.services} columns={[{ label: 'Code', key: 'code' }, { label: 'Service', key: 'name' }, { label: 'Category', key: 'category' }, { label: 'Price', render: (s) => inr(s.price) }, { label: 'GST', render: (s) => `${s.gst}%` }]} /></Card>}
      {tab === 'Collections' && <Card title="Today's collection by payment method"><Table rowKey="0" rows={byMethod} columns={[{ label: 'Method', render: (r) => r[0] }, { label: 'Amount', render: (r) => inr(r[1]) }]} /><h3 className="mb-2 mt-4 font-semibold">Outstanding dues</h3><Table rows={rows.filter((r) => r.t.due > 0)} columns={[{ label: 'Invoice', key: 'id' }, { label: 'Patient', key: 'patientName' }, { label: 'Due', render: (r) => inr(r.t.due) }]} empty="No dues." /></Card>}
      <InvoiceView open={!!view} inv={db.invoices.find((i) => i.id === view)} onClose={() => setView(null)} />
      <Modal open={!!adj} title="Discount / refund request" onClose={() => setAdj(null)} footer={<button className="btn-primary" disabled={!adj?.invoiceId || !adj?.amount || !adj?.reason} onClick={() => { actions.requestAdjustment({ ...adj, amount: Number(adj.amount) }); setAdj(null) }}>Submit for approval</button>}>
        {adj && <div className="grid gap-3"><Field label="Type"><Select options={['Discount', 'Refund']} value={adj.type} onChange={(e) => setAdj({ ...adj, type: e.target.value })} /></Field><Field label="Invoice"><Select placeholder="Select invoice" options={db.invoices.map((i) => ({ value: i.id, label: `${i.id} · ${i.patientName}` }))} value={adj.invoiceId} onChange={(e) => setAdj({ ...adj, invoiceId: e.target.value })} /></Field><Field label="Amount (₹)"><Input type="number" value={adj.amount} onChange={(e) => setAdj({ ...adj, amount: e.target.value })} /></Field><Field label="Reason"><Input value={adj.reason} onChange={(e) => setAdj({ ...adj, reason: e.target.value })} /></Field></div>}
      </Modal>
      <Modal open={!!svc} title="Add service" onClose={() => setSvc(null)} footer={<button className="btn-primary" disabled={!svc?.code || !svc?.name || !svc?.price} onClick={() => { actions.addService({ ...svc, price: Number(svc.price), gst: Number(svc.gst) }); setSvc(null) }}>Save</button>}>
        {svc && <div className="grid gap-3 sm:grid-cols-2">{[['code', 'Code'], ['name', 'Name'], ['price', 'Price'], ['gst', 'GST %']].map(([k, l]) => <Field key={k} label={l}><Input value={svc[k]} onChange={(e) => setSvc({ ...svc, [k]: e.target.value })} /></Field>)}<Field label="Category"><Select options={['Consultation', 'Procedure', 'Radiology', 'Room', 'Package']} value={svc.category} onChange={(e) => setSvc({ ...svc, category: e.target.value })} /></Field></div>}
      </Modal>
      <Confirm open={!!decide} danger={decide?.status === 'Rejected'} title={`${decide?.status === 'Approved' ? 'Approve' : 'Reject'} ${decide?.a.type.toLowerCase()}?`} message={`${decide?.a.id}: ${inr(decide?.a.amount)} on ${decide?.a.invoiceId} — ${decide?.a.reason}`} onClose={() => setDecide(null)} onConfirm={async () => { await run(async () => actions.decideAdjustment(decide.a.id, decide.status), `${decide.a.type} ${decide.status.toLowerCase()}`); setDecide(null) }} />
    </>
  )
}
