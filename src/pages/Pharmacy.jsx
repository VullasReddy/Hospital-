import { useState } from 'react'
import { useStore } from '../store/store'
import { PageHeader, Card, Badge, Select, Input, Field, useAction, Modal, Confirm, Letterhead, PrintButton, inr, Table, Tabs, DemoNote, Empty } from '../components/ui'

const daysTo = (d, today) => Math.round((new Date(d) - new Date(today)) / 864e5)

// FEFO allocation across non-expired batches.
export function allocate(med, qty, today) {
  if (!med) return { lines: [], short: qty }
  const out = []; let left = qty
  for (const b of [...med.batches].filter((b) => b.expiry >= today && b.qty > 0).sort((a, b) => a.expiry.localeCompare(b.expiry))) { if (!left) break; const take = Math.min(left, b.qty); out.push({ medicineId: med.id, name: med.name, batch: b.batch, expiry: b.expiry, qty: take, mrp: b.mrp, gst: med.gst }); left -= take }
  return { lines: out, short: left }
}

function Dispense() {
  const { db, medicines, actions, TODAY } = useStore(); const [run, busy] = useAction()
  const [pid, setPid] = useState(''); const [rxId, setRxId] = useState(''); const [bill, setBill] = useState(null); const [confirm, setConfirm] = useState(false)
  const rxList = db.prescriptions.filter((r) => !r.dispensed && (!pid || r.patientId === pid)); const rx = db.prescriptions.find((r) => r.id === rxId)
  const plan = rx ? rx.items.map((it) => ({ it, ...allocate(db.medicines.find((m) => m.id === it.medicineId), it.qty, TODAY) })) : []
  const lines = plan.flatMap((p) => p.lines); const sub = lines.reduce((s, l) => s + l.qty * l.mrp, 0); const gst = lines.reduce((s, l) => s + (l.qty * l.mrp * l.gst) / (100 + l.gst), 0)
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card title="Load prescription">
        <Field label="Patient"><Select placeholder="All patients" options={db.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))} value={pid} onChange={(e) => { setPid(e.target.value); setRxId('') }} /></Field>
        <ul className="mt-3 space-y-2">{rxList.map((r) => <li key={r.id}><button onClick={() => setRxId(r.id)} className={`w-full rounded-lg p-2 text-left text-sm ring-1 ${rxId === r.id ? 'bg-brand-100 ring-brand-400' : 'ring-brand-100 hover:bg-brand-50'}`}><b>{r.id}</b> · {r.patientName}<div className="text-xs text-stone-500">{r.doctor} · {r.date}</div></button></li>)}{!rxList.length && <Empty text="No pending prescriptions." />}</ul>
      </Card>
      <Card title="Dispense (FEFO by batch)" className="lg:col-span-2">
        {!rx ? <Empty text="Select a prescription." /> : <>
          <Table rowKey="name" rows={plan.map((p) => ({ name: p.it.name, ...p }))} columns={[{ label: 'Medicine', key: 'name' }, { label: 'Required', render: (r) => r.it.qty }, { label: 'Batches allocated', render: (r) => r.lines.map((l) => `${l.batch} ×${l.qty} (exp ${l.expiry})`).join(', ') || '—' }, { label: 'Stock', render: (r) => (r.short ? <Badge color="red">{`Short by ${r.short}`}</Badge> : <Badge color="green">OK</Badge>) }]} />
          <p className="mt-2 text-xs text-stone-500">Expired batches are excluded automatically and cannot be sold.</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><div className="text-sm">Total (incl. GST): <b>{inr(sub)}</b></div><button className="btn-primary" disabled={busy || !lines.length} onClick={() => setConfirm(true)}>Dispense & bill</button></div>
        </>}
      </Card>
      <Confirm open={confirm} title="Dispense medicines?" message={`Stock will be reduced and a pharmacy bill of ${inr(sub)} created for ${rx?.patientName}.`} onClose={() => setConfirm(false)} onConfirm={async () => { await run(() => actions.dispense(rx.id, lines, rx.patientName), 'Dispensed'); setBill({ rx, lines, sub, gst }); setConfirm(false); setRxId('') }} />
      <Modal open={!!bill} wide title="Pharmacy bill" onClose={() => setBill(null)} footer={<PrintButton />}>
        {bill && <div className="print-area text-sm"><Letterhead title="Pharmacy Bill (GST)" /><div className="mb-2"><b>Patient:</b> {bill.rx.patientName} · <b>Rx:</b> {bill.rx.id} · <b>Date:</b> {TODAY}</div>
          <Table rowKey="batch" rows={bill.lines} columns={[{ label: 'Item', key: 'name' }, { label: 'Batch', key: 'batch' }, { label: 'Exp', key: 'expiry' }, { label: 'Qty', key: 'qty' }, { label: 'MRP', render: (r) => inr(r.mrp) }, { label: 'GST %', key: 'gst' }, { label: 'Amount', render: (r) => inr(r.qty * r.mrp) }]} />
          <div className="mt-2 text-right">Included GST: {inr(bill.gst)}<br /><b>Total: {inr(bill.sub)}</b></div><p className="mt-2 text-xs text-stone-500">Payment is recorded in Billing; this demo does not process payments.</p></div>}
      </Modal>
    </div>
  )
}

export default function Pharmacy() {
  const { db, suppliers, actions, TODAY, user } = useStore(); const [run] = useAction()
  const [tab, setTab] = useState('Stock'); const [q, setQ] = useState(''); const [adj, setAdj] = useState(null); const [po, setPo] = useState(false); const [poV, setPoV] = useState({ supplierId: '', medicineId: '', qty: '', rate: '' }); const [recv, setRecv] = useState(null); const [addMed, setAddMed] = useState(false); const [mv, setMv] = useState({ name: '', generic: '', category: 'Tablet', hsn: '', gst: 12, reorder: 100 })
  const meds = db.medicines.filter((m) => !q || `${m.name} ${m.generic}`.toLowerCase().includes(q.toLowerCase()))
  const stock = (m) => m.batches.reduce((s, b) => s + (b.expiry >= TODAY ? b.qty : 0), 0)
  const allBatches = db.medicines.flatMap((m) => m.batches.map((b) => ({ ...b, name: m.name, medicineId: m.id, key: m.id + b.batch, d: daysTo(b.expiry, TODAY) }))).sort((a, b) => a.d - b.d)
  const expiring = allBatches.filter((b) => b.d <= 90 && b.qty > 0)
  return (
    <>
      <PageHeader title="Pharmacy" subtitle="Inventory, purchases, expiry and dispensing" actions={<><button className="btn-outline" onClick={() => setAddMed(true)}>+ Medicine</button><button className="btn-primary" onClick={() => setPo(true)}>+ Purchase order</button></>} />
      <DemoNote />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="card p-3 text-sm"><b className="text-red-600">{allBatches.filter((b) => b.d < 0 && b.qty).length}</b> expired batches (blocked)</div>
        <div className="card p-3 text-sm"><b className="text-amber-700">{expiring.filter((b) => b.d >= 0).length}</b> batches expiring in 90 days</div>
        <div className="card p-3 text-sm"><b className="text-amber-700">{db.medicines.filter((m) => stock(m) < m.reorder).length}</b> medicines below reorder level</div>
      </div>
      <Tabs tabs={['Stock', 'Expiry tracking', 'Dispense', 'Purchase orders', 'Suppliers', 'Adjustments']} value={tab} onChange={setTab} />
      {tab === 'Stock' && <Card><input className="input mb-3" aria-label="Search medicines" placeholder="Search medicine or generic name" value={q} onChange={(e) => setQ(e.target.value)} />
        <Table rows={meds} empty="No medicines found." columns={[{ label: 'Medicine', render: (m) => <><div className="font-medium">{m.name}</div><div className="text-xs text-stone-500">{m.generic} · {m.category}</div></> }, { label: 'HSN', key: 'hsn' }, { label: 'GST', render: (m) => `${m.gst}%` }, { label: 'Usable stock', render: (m) => <span className={stock(m) < m.reorder ? 'font-semibold text-amber-700' : ''}>{stock(m)}</span> }, { label: 'Reorder at', key: 'reorder' },
          { label: 'Batches', render: (m) => <div className="space-y-1">{m.batches.map((b) => <div key={b.batch} className="flex flex-wrap items-center gap-1 text-xs">{b.batch} · {b.qty} · exp {b.expiry} · {inr(b.mrp)} {b.expiry < TODAY && <Badge>Expired</Badge>}</div>)}</div> },
          { label: 'Status', render: (m) => (stock(m) < m.reorder ? <Badge>Low stock</Badge> : <Badge color="green">OK</Badge>) }, { label: '', render: (m) => <button className="btn-outline btn-sm" onClick={() => setAdj({ medicineId: m.id, name: m.name, batch: m.batches[0]?.batch || '', delta: '', reason: '' })} disabled={!m.batches.length}>Adjust</button> }]} /></Card>}
      {tab === 'Expiry tracking' && <Card><Table rowKey="key" rows={expiring} empty="No batches expiring in 90 days." columns={[{ label: 'Medicine', key: 'name' }, { label: 'Batch', key: 'batch' }, { label: 'Qty', key: 'qty' }, { label: 'Expiry', key: 'expiry' }, { label: 'Status', render: (b) => (b.d < 0 ? <Badge>Expired</Badge> : <Badge color={b.d <= 30 ? 'red' : b.d <= 60 ? 'amber' : 'blue'}>{`${b.d} days`}</Badge>) }, { label: '', render: (b) => b.d < 0 && <button className="btn-outline btn-sm" onClick={() => setAdj({ medicineId: b.medicineId, name: b.name, batch: b.batch, delta: -b.qty, reason: 'Expired – write off' })}>Write off</button> }]} /></Card>}
      {tab === 'Dispense' && <Dispense />}
      {tab === 'Purchase orders' && <Card><Table rows={db.purchaseOrders} empty="No purchase orders found." columns={[{ label: 'PO', key: 'id' }, { label: 'Supplier', render: (p) => suppliers.find((s) => s.id === p.supplierId)?.name }, { label: 'Date', key: 'date' }, { label: 'Items', render: (p) => p.items.map((i) => `${db.medicines.find((m) => m.id === i.medicineId)?.name} × ${i.qty} @ ${inr(i.rate)}`).join(', ') }, { label: 'Value', render: (p) => inr(p.items.reduce((s, i) => s + i.qty * i.rate, 0)) }, { label: 'Status', render: (p) => <Badge>{p.status}</Badge> }, { label: '', render: (p) => p.status === 'Ordered' && <button className="btn-primary btn-sm" onClick={() => setRecv(p)}>Goods receipt</button> }]} /></Card>}
      {tab === 'Suppliers' && <Card><Table rows={suppliers} empty="No suppliers found." columns={[{ label: 'Supplier', key: 'name' }, { label: 'GSTIN', key: 'gstin' }, { label: 'Phone', key: 'phone' }, { label: 'Purchases', render: (s) => db.purchaseOrders.filter((p) => p.supplierId === s.id).length }, { label: 'Outstanding', render: (s) => inr(s.outstanding) }]} /></Card>}
      {tab === 'Adjustments' && <Card><Table rowKey="at" rows={db.stockAdjustments.map((a, i) => ({ ...a, at: `${a.at}#${i}` }))} empty="No stock adjustments yet." columns={[{ label: 'Date', render: (a) => a.at.split('#')[0] }, { label: 'Medicine', render: (a) => db.medicines.find((m) => m.id === a.medicineId)?.name }, { label: 'Batch', key: 'batch' }, { label: 'Change', key: 'delta' }, { label: 'Reason', key: 'reason' }, { label: 'By', key: 'by' }]} /></Card>}
      <Modal open={!!adj} title={`Stock adjustment · ${adj?.name}`} onClose={() => setAdj(null)} footer={<button className="btn-primary" disabled={!adj?.delta || !adj?.reason} onClick={() => { actions.adjustStock(adj.medicineId, adj.batch, Number(adj.delta), adj.reason); setAdj(null) }}>Save adjustment</button>}>
        {adj && <div className="grid gap-3"><Field label="Batch"><Select options={db.medicines.find((m) => m.id === adj.medicineId).batches.map((b) => b.batch)} value={adj.batch} onChange={(e) => setAdj({ ...adj, batch: e.target.value })} /></Field><Field label="Quantity change (+/-)"><Input type="number" value={adj.delta} onChange={(e) => setAdj({ ...adj, delta: e.target.value })} /></Field><Field label="Reason"><Select placeholder="Select reason" options={['Damaged', 'Expired – write off', 'Physical count correction', 'Transfer to ward', 'Return to supplier']} value={adj.reason} onChange={(e) => setAdj({ ...adj, reason: e.target.value })} /></Field></div>}
      </Modal>
      <Modal open={po} title="New purchase order" onClose={() => setPo(false)} footer={<button className="btn-primary" disabled={!poV.supplierId || !poV.medicineId || !poV.qty} onClick={() => { actions.createPO({ supplierId: poV.supplierId, items: [{ medicineId: poV.medicineId, qty: Number(poV.qty), rate: Number(poV.rate) || 0 }] }); setPo(false); setTab('Purchase orders') }}>Create PO</button>}>
        <div className="grid gap-3"><Field label="Supplier"><Select placeholder="Select" options={suppliers.map((s) => ({ value: s.id, label: s.name }))} value={poV.supplierId} onChange={(e) => setPoV({ ...poV, supplierId: e.target.value })} /></Field><Field label="Medicine"><Select placeholder="Select" options={db.medicines.map((m) => ({ value: m.id, label: m.name }))} value={poV.medicineId} onChange={(e) => setPoV({ ...poV, medicineId: e.target.value })} /></Field><div className="grid grid-cols-2 gap-2"><Field label="Quantity"><Input type="number" value={poV.qty} onChange={(e) => setPoV({ ...poV, qty: e.target.value })} /></Field><Field label="Rate (₹)"><Input type="number" value={poV.rate} onChange={(e) => setPoV({ ...poV, rate: e.target.value })} /></Field></div></div>
      </Modal>
      <Confirm open={!!recv} title={`Goods receipt · ${recv?.id}`} message="Received items will be added to stock as a new batch (demo expiry assigned). Confirm the delivered quantity matches the PO." confirmLabel="Receive goods" onClose={() => setRecv(null)} onConfirm={async () => { await run(async () => actions.receivePO(recv.id), 'Stock received'); setRecv(null) }} />
      <Modal open={addMed} title="Add medicine to master" onClose={() => setAddMed(false)} footer={<button className="btn-primary" disabled={!mv.name || !mv.generic} onClick={() => { actions.addMedicine({ ...mv, gst: Number(mv.gst), reorder: Number(mv.reorder) }); setAddMed(false) }}>Save</button>}>
        <div className="grid gap-3 sm:grid-cols-2">{[['name', 'Brand name'], ['generic', 'Generic name'], ['hsn', 'HSN code'], ['gst', 'GST %'], ['reorder', 'Reorder level']].map(([k, l]) => <Field key={k} label={l}><Input value={mv[k]} onChange={(e) => setMv({ ...mv, [k]: e.target.value })} /></Field>)}<Field label="Category"><Select options={['Tablet', 'Capsule', 'Syrup', 'Injection', 'Ointment']} value={mv.category} onChange={(e) => setMv({ ...mv, category: e.target.value })} /></Field></div>
      </Modal>
    </>
  )
}
