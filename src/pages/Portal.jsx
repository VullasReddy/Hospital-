import { useState } from 'react'
import { useStore } from '../store/store'
import { PageHeader, Card, Badge, Table, Tabs, DemoNote, inr, Empty, QrBox } from '../components/ui'
import { BookingForm, AppointmentActions } from './Appointments'
import { LabReport } from './Lab'
import { PrescriptionPrint } from './OPD'
import { InvoiceView } from './Billing'
import { invoiceTotals } from './Dashboard'

export default function Portal() {
  const { user, db, labTests } = useStore(); const [tab, setTab] = useState('Overview')
  const [rep, setRep] = useState(null); const [rx, setRx] = useState(null); const [inv, setInv] = useState(null)
  const p = db.patients.find((x) => x.id === user.patientId)
  if (!p) return <Empty text="Patient record not linked to this account." />
  const appts = db.appointments.filter((a) => a.patientId === p.id); const labs = db.labOrders.filter((o) => o.patientId === p.id && o.approval === 'Approved')
  const rxs = db.prescriptions.filter((r) => r.patientId === p.id); const bills = db.invoices.filter((i) => i.patientId === p.id)
  const upcoming = appts.filter((a) => ['Booked', 'Waiting'].includes(a.status))
  return (
    <>
      <PageHeader title={`Hello, ${p.name.split(' ')[0]}`} subtitle={<span>Patient ID <span className="font-mono">{p.id}</span></span>} />
      <DemoNote>You are viewing the patient portal with sample data.</DemoNote>
      <Tabs tabs={['Overview', 'Book appointment', 'My appointments', 'Lab reports', 'Prescriptions', 'Bills']} value={tab} onChange={setTab} />
      {tab === 'Overview' && <div className="grid gap-4 md:grid-cols-3">
        <Card title="My health card"><div className="flex items-center gap-3"><QrBox value={p.id} /><div className="text-sm"><div className="font-semibold">{p.name}</div><div>{p.age} yrs · {p.gender} · {p.blood}</div><div className="text-xs text-stone-500">Allergies: {p.allergies.join(', ') || 'None'}</div></div></div></Card>
        <Card title="Upcoming appointments">{upcoming.length ? <ul className="space-y-2 text-sm">{upcoming.map((a) => <li key={a.id}><b>{a.date} {a.slot}</b> · {a.doctorName}<div className="text-xs">Token {a.token} · <Badge>{a.status}</Badge></div></li>)}</ul> : <Empty text="No upcoming appointments." />}<button className="btn-primary mt-3 w-full" onClick={() => setTab('Book appointment')}>Book appointment</button></Card>
        <Card title="Quick summary"><ul className="space-y-1 text-sm"><li>{labs.length} lab reports available</li><li>{rxs.length} prescriptions</li><li>{inr(bills.reduce((s, i) => s + invoiceTotals(i).due, 0))} pending dues</li></ul></Card>
      </div>}
      {tab === 'Book appointment' && <Card title="Book an online appointment"><BookingForm fixedPatient={p.id} defaultType="Online" /></Card>}
      {tab === 'My appointments' && <Card><Table rows={appts} columns={[{ label: 'Date', key: 'date' }, { label: 'Time', key: 'slot' }, { label: 'Doctor', key: 'doctorName' }, { label: 'Token', key: 'token' }, { label: 'Status', render: (a) => <Badge>{a.status}</Badge> }, { label: '', render: (a) => <AppointmentActions a={a} /> }]} /></Card>}
      {tab === 'Lab reports' && <Card><Table rows={labs} empty="No approved reports yet. Reports appear after doctor approval." columns={[{ label: 'Date', key: 'date' }, { label: 'Test', render: (o) => labTests.find((t) => t.code === o.test)?.name }, { label: 'Doctor', key: 'orderedBy' }, { label: '', render: (o) => <button className="btn-outline btn-sm" onClick={() => setRep(o)}>View / print</button> }]} /></Card>}
      {tab === 'Prescriptions' && <Card><Table rows={rxs} columns={[{ label: 'Date', key: 'date' }, { label: 'Doctor', key: 'doctor' }, { label: 'Medicines', render: (r) => r.items.map((i) => i.name).join(', ') }, { label: '', render: (r) => <button className="btn-outline btn-sm" onClick={() => setRx(r)}>View</button> }]} /></Card>}
      {tab === 'Bills' && <Card><Table rows={bills} columns={[{ label: 'Invoice', key: 'id' }, { label: 'Date', key: 'date' }, { label: 'Total', render: (i) => inr(invoiceTotals(i).total) }, { label: 'Due', render: (i) => inr(invoiceTotals(i).due) }, { label: 'Status', render: (i) => <Badge>{invoiceTotals(i).status}</Badge> }, { label: '', render: (i) => <button className="btn-outline btn-sm" onClick={() => setInv(i.id)}>View</button> }]} /><p className="mt-2 text-xs text-stone-500">Online bill payment will be available once a payment gateway is connected. No payments are taken in this demo.</p></Card>}
      <LabReport open={!!rep} order={rep} onClose={() => setRep(null)} />
      <PrescriptionPrint open={!!rx} rx={rx} onClose={() => setRx(null)} />
      <InvoiceView open={!!inv} allowPay={false} inv={db.invoices.find((i) => i.id === inv)} onClose={() => setInv(null)} />
    </>
  )
}
