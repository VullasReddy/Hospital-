import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { useStore } from '../store/store'
import { PageHeader, Card, Badge, Select, Input, Field, Table, Tabs, DemoNote, downloadCsv, inr, Empty } from '../components/ui'
import { invoiceTotals } from './Dashboard'
import { salary } from './HR'

export function Reports() {
  const { db, doctors, departments, revenueDaily, doctorPerformance, labTests, TODAY, employees } = useStore()
  const [from, setFrom] = useState(''); const [to, setTo] = useState(TODAY); const [dept, setDept] = useState(''); const [doc, setDoc] = useState(''); const [kind, setKind] = useState('Appointments')
  const inRange = (d) => (!from || d >= from) && (!to || d <= to)
  const data = {
    Appointments: db.appointments.filter((a) => inRange(a.date) && (!dept || a.dept === dept) && (!doc || a.doctorId === doc)).map((a) => ({ id: a.id, date: a.date, slot: a.slot, token: a.token, patient: a.patientName, doctor: a.doctorName, department: a.dept, type: a.type, status: a.status })),
    'Billing / collections': db.invoices.filter((i) => inRange(i.date)).map((i) => { const t = invoiceTotals(i); return { invoice: i.id, date: i.date, patient: i.patientName, type: i.type, total: t.total, paid: t.paid, deposit: i.deposit, due: t.due, status: t.status } }),
    'Doctor performance': doctorPerformance.filter((p) => !doc || p.doctorId === doc).map((p) => ({ doctor: p.name, department: doctors.find((d) => d.id === p.doctorId).dept, patients: p.patients, revenue: p.revenue, avg_minutes: p.avgMins, follow_up_pct: p.followUp, rating: p.rating })).filter((r) => !dept || r.department === dept),
    'Lab tests': db.labOrders.filter((o) => inRange(o.date)).map((o) => ({ order: o.id, date: o.date, patient: o.patientName, test: labTests.find((t) => t.code === o.test)?.name, status: o.status, approval: o.approval })),
    'IPD admissions': db.admissions.filter((a) => inRange(a.admittedOn)).map((a) => ({ ip: a.id, patient: a.patientName, doctor: a.doctor, admitted: a.admittedOn, discharged: a.dischargedOn || '', status: a.status })),
    'Payroll register': employees.map((e) => ({ employee: e.name, department: e.dept, ...salary(e) })),
  }[kind]
  const cols = data[0] ? Object.keys(data[0]).map((k) => ({ label: k.replace(/_/g, ' '), key: k, render: typeof data[0][k] === 'number' && /total|paid|due|revenue|gross|net|basic|deposit/.test(k) ? (r) => inr(r[k]) : undefined })) : []
  return (
    <>
      <PageHeader title="Reports" subtitle="Filter by date, department and doctor; export to CSV" actions={<><button className="btn-outline" disabled={!data.length} onClick={() => downloadCsv(`${kind.replace(/\W+/g, '_').toLowerCase()}_${TODAY}.csv`, data)}>⬇ Export CSV</button><button className="btn-outline" onClick={() => window.print()}>🖨 Print / PDF</button></>} />
      <DemoNote>Reports are generated from demo data in the browser. Excel/PDF export from the server will need the reporting API.</DemoNote>
      <Card className="no-print mb-4"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5"><Field label="Report"><Select options={['Appointments', 'Billing / collections', 'Doctor performance', 'Lab tests', 'IPD admissions', 'Payroll register']} value={kind} onChange={(e) => setKind(e.target.value)} /></Field><Field label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field><Field label="To"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field><Field label="Department"><Select placeholder="All" options={departments} value={dept} onChange={(e) => setDept(e.target.value)} /></Field><Field label="Doctor"><Select placeholder="All" options={doctors.map((d) => ({ value: d.id, label: d.name }))} value={doc} onChange={(e) => setDoc(e.target.value)} /></Field></div></Card>
      {kind === 'Billing / collections' && <Card title="Department revenue (14 days)" className="mb-4"><div className="h-64"><ResponsiveContainer><BarChart data={revenueDaily}><XAxis dataKey="date" fontSize={11} /><YAxis fontSize={11} tickFormatter={(v) => `${v / 1000}k`} /><Tooltip formatter={(v) => inr(v)} /><Legend /><Bar dataKey="OPD" stackId="a" fill="#d4a15a" /><Bar dataKey="IPD" stackId="a" fill="#9a672c" /><Bar dataKey="Lab" stackId="a" fill="#5c3c1e" /><Bar dataKey="Pharmacy" stackId="a" fill="#e3bf85" /></BarChart></ResponsiveContainer></div></Card>}
      <Card title={`${kind} · ${data.length} rows`}><Table rowKey={cols[0]?.key} rows={data} columns={cols} empty="No data for these filters." /></Card>
    </>
  )
}

export function Notifications() {
  const { db, actions } = useStore(); const [ch, setCh] = useState('')
  const rows = db.notifications.filter((n) => !ch || n.channel === ch)
  return (
    <>
      <PageHeader title="Notification centre" subtitle="System alerts and patient messages" actions={<button className="btn-outline" onClick={actions.markAllRead}>Mark all read</button>} />
      <DemoNote>SMS and email entries are queued in demo mode only. Nothing is delivered until the backend SMS/email service (Celery + gateway) is connected.</DemoNote>
      <Card actions={<Select aria-label="Channel" placeholder="All channels" options={['SMS', 'Email', 'System']} value={ch} onChange={(e) => setCh(e.target.value)} />}>
        <ul className="divide-y divide-brand-100">{rows.map((n) => <li key={n.id} className={`flex flex-wrap items-start justify-between gap-2 py-2.5 ${n.read ? 'opacity-70' : ''}`}><div><div className="flex items-center gap-2"><Badge color={n.channel === 'System' ? 'brand' : 'blue'}>{n.channel}</Badge>{!n.read && <span className="h-2 w-2 rounded-full bg-red-500" aria-label="unread" />}<span className="text-sm font-medium">{n.text}</span></div><div className="text-xs text-stone-500">To: {n.to} · {n.at}</div></div><span className="text-xs text-stone-500">{n.status}</span></li>)}</ul>
        {!rows.length && <Empty text="No notifications." />}
      </Card>
    </>
  )
}

export function Settings() {
  const { db, hospitalProfile, departments, services, ROLES, toast, actions } = useStore(); const [tab, setTab] = useState('Hospital profile'); const [hp, setHp] = useState(hospitalProfile); const [q, setQ] = useState('')
  useEffect(() => { setHp(hospitalProfile) }, [hospitalProfile])
  const logs = db.auditLogs.filter((l) => !q || `${l.user} ${l.entity} ${l.action}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <PageHeader title="Settings & Audit" subtitle="Hospital profile, masters, roles and audit log" />
      <Tabs tabs={['Hospital profile', 'Departments', 'Tax settings', 'Roles & access', 'Templates', 'Audit log']} value={tab} onChange={setTab} />
      {tab === 'Hospital profile' && <Card><form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); try { await actions.updateHospitalProfile(hp); toast('Hospital profile saved') } catch (err) { toast(err.message || 'Could not save profile', 'error') } }}>{[['name', 'Hospital name'], ['address', 'Address'], ['phone', 'Phone'], ['email', 'Email'], ['gstin', 'GSTIN']].map(([k, l]) => <Field key={k} label={l}><Input value={hp[k]} onChange={(e) => setHp({ ...hp, [k]: e.target.value })} /></Field>)}<div className="sm:col-span-2"><button className="btn-primary">Save</button></div></form></Card>}
      {tab === 'Departments' && <Card><ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{departments.map((d) => <li key={d} className="rounded-lg bg-brand-50 p-3 text-sm font-medium">{d}</li>)}</ul></Card>}
      {tab === 'Tax settings' && <Card><Table rowKey="code" rows={services} columns={[{ label: 'Service', key: 'name' }, { label: 'Category', key: 'category' }, { label: 'GST %', key: 'gst' }]} /><p className="mt-2 text-xs text-stone-500">Medicine GST rates are managed in the pharmacy medicine master. Confirm tax rates with your accountant; values here are samples.</p></Card>}
      {tab === 'Roles & access' && <Card><Table rowKey="0" rows={Object.entries(ROLES)} columns={[{ label: 'Role', render: (r) => r[1] }, { label: 'Key', render: (r) => <code>{r[0]}</code> }]} /><p className="mt-2 text-xs text-stone-500">Menus in this app are filtered by role for convenience only. Real permissions must be enforced by the Django API.</p></Card>}
      {tab === 'Templates' && <Card><ul className="space-y-2 text-sm">{['Appointment confirmation SMS: “Dear {name}, your appointment with {doctor} on {date} at {time} is confirmed. Token {token}.”', 'Lab report ready SMS: “Dear {name}, your {test} report is ready. View it in the patient portal.”', 'Prescription / invoice / discharge summary print letterhead'].map((t) => <li key={t} className="rounded-lg bg-brand-50 p-3">{t}</li>)}</ul></Card>}
      {tab === 'Audit log' && <Card><input className="input mb-3" aria-label="Search audit log" placeholder="Search user, action or entity" value={q} onChange={(e) => setQ(e.target.value)} /><Table rowKey="at" rows={logs.map((l, i) => ({ ...l, k: i }))} columns={[{ label: 'Time', key: 'at' }, { label: 'User', key: 'user' }, { label: 'Role', key: 'role' }, { label: 'Action', render: (l) => <Badge color="brand">{l.action}</Badge> }, { label: 'Entity', key: 'entity' }, { label: 'IP', key: 'ip' }]} /></Card>}
    </>
  )
}
