import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, PieChart, Pie, Cell } from 'recharts'
import Icon from '../components/Icon'
import { useStore } from '../store/store'
import { PageHeader, Card, Stat, Badge, Table, DemoNote, inr, Loading, Empty } from '../components/ui'
import { withFallback } from '../api/client'
import { dashboardApi } from '../api/services'

export function useWardOccupancy() {
  const { db, wards } = useStore()
  return wards.map((w) => { const b = db.beds.filter((x) => x.wardId === w.id); const occ = b.filter((x) => x.status === 'Occupied').length; return { ward: w.name, total: b.length, occupied: occ, available: b.filter((x) => x.status === 'Available').length, pct: b.length ? Math.round((occ / b.length) * 100) : 0 } })
}
export function useAlerts() {
  const { db, TODAY } = useStore()
  const a = []
  db.medicines.forEach((m) => { const qty = m.batches.reduce((s, b) => s + (b.expiry >= TODAY ? b.qty : 0), 0); if (qty < m.reorder) a.push({ type: 'Low stock', text: `${m.name}: ${qty} units (reorder at ${m.reorder})`, to: '/pharmacy' }); m.batches.forEach((b) => { if (b.expiry < TODAY && b.qty) a.push({ type: 'Expired', text: `${m.name} batch ${b.batch} expired — blocked from sale`, to: '/pharmacy' }); else if ((new Date(b.expiry) - new Date(TODAY)) / 864e5 <= 60) a.push({ type: 'Pending', text: `${m.name} batch ${b.batch} expires ${b.expiry}`, to: '/pharmacy' }) }) })
  db.labOrders.filter((o) => o.status === 'Completed' && o.approval === 'Pending').forEach((o) => a.push({ type: 'Pending approval', text: `Lab ${o.id} (${o.test}) awaiting doctor approval`, to: '/lab' }))
  db.invoices.forEach((i) => { const due = invoiceTotals(i).due; if (due > 0) a.push({ type: 'Unpaid', text: `${i.id} · ${i.patientName}: ${inr(due)} due`, to: '/billing' }) })
  return a
}
export function invoiceTotals(i) {
  const sub = i.items.reduce((s, x) => s + x.qty * x.rate, 0); const tax = i.items.reduce((s, x) => s + (x.qty * x.rate * (x.gst || 0)) / 100, 0)
  const total = sub + tax - (i.discount || 0); const paid = i.payments.reduce((s, p) => s + Number(p.amount), 0); const ins = i.insurance?.status === 'Settled' ? i.insurance.amount : 0
  const due = Math.max(0, total - paid - (i.deposit || 0) - ins)
  return { sub, tax, total, paid, due, status: due <= 0 ? 'Paid' : paid + (i.deposit || 0) > 0 ? 'Partially paid' : 'Unpaid' }
}

export function HospitalArt({ fade = true }) {
  return (
    <svg viewBox="0 0 420 170" className="h-full w-full" aria-hidden preserveAspectRatio="xMaxYMax meet">
      <defs>
        <linearGradient id="hb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#efe4d4" /></linearGradient>
        <linearGradient id="hg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#8fb4cf" /><stop offset="1" stopColor="#3f6683" /></linearGradient>
        <linearGradient id="fade" x1="0" x2="1"><stop offset="0" stopColor="#fdf6ec" /><stop offset=".35" stopColor="#fdf6ec" stopOpacity="0" /></linearGradient>
      </defs>
      <circle cx="390" cy="95" r="40" fill="#e8b678" opacity=".45" /><circle cx="70" cy="110" r="30" fill="#e8c49a" opacity=".35" />
      <rect x="120" y="35" width="250" height="135" rx="4" fill="url(#hb)" />
      <rect x="120" y="35" width="250" height="14" fill="#e9dcc8" />
      {Array.from({ length: 4 }).map((_, r) => Array.from({ length: 9 }).map((_, c) => <rect key={`${r}${c}`} x={132 + c * 26} y={58 + r * 24} width="20" height="16" rx="1.5" fill="url(#hg)" opacity={0.85} />))}
      <rect x="155" y="5" width="140" height="34" rx="3" fill="#fff" stroke="#e5d6bf" />
      <path d="M170 14h6v6h6v6h-6v6h-6v-6h-6v-6h6z" fill="#2f5c84" />
      <text x="190" y="30" fontFamily="Poppins, sans-serif" fontWeight="700" fontSize="17" fill="#2f5c84">HOSPITAL</text>
      <rect x="225" y="140" width="40" height="30" fill="#5b7f99" />
      <g fill="#c98d4a" opacity=".85"><circle cx="105" cy="140" r="18" /><circle cx="390" cy="140" r="22" /><circle cx="410" cy="120" r="16" /></g>
      {fade && <rect x="0" y="0" width="420" height="170" fill="url(#fade)" />}
    </svg>
  )
}

export function DoctorsArt() {
  const people = [[40, '#f3f6f8', '#2f8f9d'], [90, '#ffffff', '#8a5a2b'], [140, '#ffffff', '#3a3a3a'], [190, '#f3f6f8', '#5a3a22'], [235, '#7fb7c4', '#2a2a2a']]
  return (
    <svg viewBox="0 0 270 150" className="w-full" aria-hidden>
      {people.map(([x, coat, hair], i) => { const y = i === 2 ? 0 : i === 1 || i === 3 ? 8 : 16; return (
        <g key={i} transform={`translate(${x - 25},${y})`}>
          <path d="M5 150 C5 95, 15 78, 25 76 C35 78, 45 95, 45 150Z" fill={coat} stroke="#d9cbb7" />
          <path d="M20 78 L25 100 L30 78" fill="#cfe3ea" />
          {i !== 4 && <path d="M14 92 q0 18 8 22 M36 92 q0 18 -8 22" stroke="#555" strokeWidth="1.5" fill="none" />}
          <circle cx="25" cy="58" r="13" fill="#d9a37a" />
          <path d={i % 2 ? 'M12 58 C10 38, 40 38, 38 58 C36 48, 14 48, 12 58Z' : 'M12 54 C14 42, 36 42, 38 54 C30 48, 20 48, 12 54Z'} fill={hair} />
        </g>) })}
    </svg>
  )
}

function KpiCard({ icon, label, value, trend, seed, bar }) {
  const { kpiSpark } = useStore(); const data = kpiSpark(seed); const id = `k${seed}`
  return (
    <div className="card relative overflow-hidden p-4">
      <div className="flex items-start gap-3">
        <div className="icon-tile h-12 w-12 shrink-0"><Icon name={icon} size={22} /></div>
        <div className="min-w-0"><div className="truncate text-sm text-stone-600">{label}</div><div className="flex flex-wrap items-baseline gap-x-2"><span className="text-2xl font-semibold text-stone-900">{value}</span>{trend != null && <span className="whitespace-nowrap text-xs font-medium text-brand-600">+ {trend}%</span>}</div></div>
      </div>
      {bar != null ? (
        <div className="mt-5 h-2.5 rounded-full bg-brand-100" role="progressbar" aria-valuenow={bar} aria-valuemin={0} aria-valuemax={100} aria-label={`${label} ${bar}%`}><div className="h-2.5 rounded-full bg-gradient-to-r from-brand-300 to-brand-500" style={{ width: `${bar}%` }} /></div>
      ) : (
        <div className="-mx-4 -mb-4 mt-1 h-12"><ResponsiveContainer><AreaChart data={data} margin={{ top: 4, bottom: 0, left: 0, right: 0 }}><defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={seed % 2 ? '#e7a27f' : '#d9a560'} stopOpacity=".35" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs><Area type="monotone" dataKey="v" stroke={seed % 2 ? '#e7a27f' : '#d9a560'} strokeWidth={1.6} fill={`url(#${id})`} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div>
      )}
    </div>
  )
}

const actIcon = { CREATE: 'user', UPDATE: 'flask', APPROVE: 'check', CANCEL: 'calendar' }
const ago = (at) => { const [d, t] = at.split(' '); if (!t) return d; const m = Math.max(1, Math.round((Date.now() - new Date(`${d}T${t.length === 5 ? t : '00:00'}`)) / 60000)); return isNaN(m) ? t : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hr ago` : d }

export default function Dashboard() {
  const { db, user, doctors, hospitalTotals: H, overview30, departmentLoad, TODAY } = useStore()
  const [summary, setSummary] = useState(null); const [range, setRange] = useState('30'); const [now, setNow] = useState(new Date())
  useEffect(() => { withFallback(dashboardApi.summary, null).then((r) => setSummary(r)) }, [])
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t) }, [])
  const occ = useWardOccupancy(); const alerts = useAlerts()
  const live = summary?.source === 'api' && summary.data
  const localTotals = {
    patients: db.patients.length,
    patientsTrend: null,
    doctors: doctors.length,
    doctorsTrend: null,
    appointments: db.appointments.filter((a) => a.date === TODAY && a.status !== 'Cancelled').length,
    appointmentsTrend: null,
    admissions: db.admissions.filter((a) => a.status === 'Admitted').length,
    admissionsTrend: null,
    bedsAvailable: db.beds.filter((b) => b.status === 'Available').length,
    bedsTotal: db.beds.length,
    occupancy: db.beds.length ? Math.round((db.beds.filter((b) => b.status === 'Occupied').length / db.beds.length) * 100) : 0,
  }
  const k = live ? { ...H, ...summary.data } : localTotals
  const series = range === '7' ? overview30.slice(-7) : range === '14' ? overview30.slice(-14) : overview30
  const occupancy = k.occupancy ?? (k.bedsTotal ? Math.round(((k.bedsTotal - k.bedsAvailable) / k.bedsTotal) * 100) : 0)
  const upcoming = db.appointments.filter((a) => a.date === TODAY && ['Booked', 'Waiting'].includes(a.status)).sort((a, b) => a.slot.localeCompare(b.slot)).slice(0, 4)
  const h = now.getHours(); const greet = h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening'
  const first = user.name.replace('Dr. ', '').split(' ')[0]
  const donutColors = ['#d9a560', '#9a672c', '#e8a483', '#7a5025', '#c7b299']
  const fmtTime = (s) => { const [hh, mm] = s.split(':').map(Number); return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}` }
  useEffect(() => { document.title = 'Dashboard · MedCare HMS' }, [])
  return (
    <>
      <section className="relative mb-5 flex min-h-[150px] flex-col justify-center gap-4 sm:justify-start overflow-hidden rounded-3xl pt-2 sm:flex-row sm:items-center">
        <div className="relative z-10">
          <h1 className="text-2xl font-semibold text-stone-900 sm:text-[28px]">{greet}, {['super_admin', 'hospital_admin', 'doctor'].includes(user.role) ? 'Dr. ' : ''}{first}! <span aria-hidden>👋</span></h1>
          <p className="mt-1 text-sm text-stone-600">Welcome to MedCare Hospital Management System</p>
          {!summary ? <p className="mt-2 text-xs text-stone-400">Loading dashboard…</p> : !live && <p className="mt-2 inline-block rounded-md bg-amber-50/80 px-2 py-0.5 text-[11px] text-amber-800">{summary?.error ? 'Offline mode · API unavailable' : 'Local mode · No records loaded'}</p>}
        </div>
        <div className="relative z-10 flex items-center gap-3 self-start rounded-xl border border-brand-200 bg-gradient-to-b from-[#f7e6c9] to-[#efd3a6] px-4 py-2 text-sm text-brand-900 shadow-sm sm:ml-16 sm:self-center">
          <Icon name="calendar" size={20} className="text-brand-700" />
          <div className="leading-tight"><div className="text-xs">{now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</div><div className="font-semibold">{now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div></div>
        </div>
        <div className="pointer-events-none absolute bottom-0 right-0 hidden h-full w-[45%] max-w-[460px] md:block"><HospitalArt /></div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard icon="users" label="Total Patients" value={k.patients.toLocaleString('en-IN')} trend={k.patientsTrend} seed={1} />
        <KpiCard icon="stethoscope" label="Total Doctors" value={k.doctors} trend={k.doctorsTrend} seed={2} />
        <KpiCard icon="calendar" label="Today's Appointments" value={k.appointments} trend={k.appointmentsTrend} seed={3} />
        <KpiCard icon="bed" label="Admissions" value={k.admissions} trend={k.admissionsTrend} seed={4} />
        <KpiCard icon="bed" label="Available Beds" value={`${k.bedsAvailable} / ${k.bedsTotal}`} bar={k.bedsTotal ? Math.round((k.bedsAvailable / k.bedsTotal) * 100) : 0} seed={5} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-12">
        <section className="card p-4 xl:col-span-5">
          <div className="mb-1 flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-semibold text-stone-900"><Icon name="chart" size={18} />Overview Analytics</h2>
            <label className="sr-only" htmlFor="rng">Range</label><select id="rng" className="rounded-lg border border-brand-200 bg-white/80 px-2 py-1 text-xs" value={range} onChange={(e) => setRange(e.target.value)}><option value="7">Last 7 Days</option><option value="14">Last 14 Days</option><option value="30">Last 30 Days</option></select></div>
          <div className="h-64">{series.length ? <ResponsiveContainer><AreaChart data={series} margin={{ left: -10, right: 8, top: 10 }}>
            <defs>{[['p', '#d9a560'], ['a', '#a36f35'], ['d', '#e8a483']].map(([id, c]) => <linearGradient key={id} id={`ov${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".28" /><stop offset="1" stopColor={c} stopOpacity="0" /></linearGradient>)}</defs>
            <CartesianGrid vertical={false} stroke="#f1e3cc" /><XAxis dataKey="date" fontSize={11} tickLine={false} axisLine={false} interval={range === '30' ? 6 : 'preserveStartEnd'} /><YAxis fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1).replace('.0', '')}K` : v)} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #efd9b4', background: '#fdf3e3' }} /><Legend verticalAlign="top" height={28} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="Patients" stroke="#d9a560" strokeWidth={2} fill="url(#ovp)" dot={false} />
            <Area type="monotone" dataKey="Appointments" stroke="#a36f35" strokeWidth={2} fill="url(#ova)" dot={false} />
            <Area type="monotone" dataKey="Admissions" stroke="#e8a483" strokeWidth={2} fill="url(#ovd)" dot={false} />
          </AreaChart></ResponsiveContainer> : <div className="grid h-full place-items-center"><Empty text="No analytics data available." /></div>}</div>
        </section>

        <section className="card p-4 xl:col-span-4">
          <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold text-stone-900">Department Load</h2><Link to="/reports" className="flex items-center gap-1 text-xs text-stone-600 hover:text-brand-700">View Details <Icon name="arrowRight" size={14} /></Link></div>
          {departmentLoad.length ? <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="relative h-48 w-48 shrink-0"><ResponsiveContainer><PieChart><Pie data={departmentLoad} dataKey="value" innerRadius="58%" outerRadius="95%" paddingAngle={1.5} stroke="#fff" strokeWidth={2} isAnimationActive={false}>{departmentLoad.map((_, i) => <Cell key={i} fill={donutColors[i]} />)}</Pie></PieChart></ResponsiveContainer>
              <div className="absolute inset-0 grid place-items-center text-center"><div><div className="text-3xl font-semibold text-stone-900">{occupancy}%</div><div className="text-xs leading-tight text-stone-500">Overall<br />Occupancy</div></div></div></div>
            <ul className="w-full min-w-0 flex-1 space-y-2.5 text-[13px]">{departmentLoad.map((d, i) => <li key={d.name} className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: donutColors[i] }} /><span className="truncate" title={d.name}>{d.name.replace("General Medicine", "Gen. Medicine")}</span></span><span className="font-medium">{d.value}%</span></li>)}</ul>
          </div> : <Empty text="No department load data available." />}
        </section>

        <section className="relative overflow-hidden rounded-2xl border border-white/70 p-5 xl:col-span-3 xl:row-span-2" style={{ background: 'linear-gradient(160deg,#fbf1e2 0%,#f6dcbc 55%,#eec39a 100%)', boxShadow: '0 10px 30px -12px rgba(122,80,37,.3)' }}>
          <svg viewBox="0 0 200 40" className="mb-4 w-full text-brand-400" aria-hidden><path d="M0 22h70l6-10 8 20 8-26 8 22 6-6h94" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M48 12c-3-5-10-3-10 2 0 4 10 10 10 10s10-6 10-10c0-5-7-7-10-2Z" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
          <h2 className="text-2xl font-semibold leading-tight text-stone-900">Advanced</h2>
          <div className="text-2xl font-semibold leading-tight text-brand-600">Healthcare<br />Management</div>
          <p className="mt-2 text-sm text-stone-600">Smart, Secure, Scalable Management</p>
          <div className="mt-6"><DoctorsArt /></div>
          <Link to="/patients" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-5 py-2.5 text-sm font-medium text-white shadow-md hover:from-brand-700">Explore Modules <Icon name="arrowRight" size={16} /></Link>
        </section>

        <section className="card p-4 xl:col-span-4">
          <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold text-stone-900"><Icon name="bolt" size={18} />Recent Activities</h2><Link to="/settings" className="flex items-center gap-1 text-xs text-stone-600 hover:text-brand-700">View All <Icon name="arrowRight" size={14} /></Link></div>
          {db.auditLogs.length ? <ol className="relative space-y-3 border-l border-dashed border-brand-200 pl-6">{db.auditLogs.slice(0, 4).map((l, i) => (
            <li key={i} className="relative flex items-start justify-between gap-3">
              <span className="absolute -left-[29px] top-3 h-2 w-2 rounded-full bg-brand-400 ring-4 ring-brand-50" />
              <div className="flex items-start gap-3"><span className="icon-tile h-9 w-9 shrink-0 rounded-full"><Icon name={actIcon[l.action] || 'note'} size={16} /></span><div><div className="text-sm font-medium text-stone-800">{l.action === 'CREATE' ? 'Created' : l.action === 'APPROVE' ? 'Approved' : l.action === 'CANCEL' ? 'Cancelled' : 'Updated'} {l.entity}</div><div className="text-xs text-stone-500">by {l.user}</div></div></div>
              <span className="whitespace-nowrap text-xs text-stone-500">{ago(l.at)}</span>
            </li>))}</ol> : <Empty text="No recent activities." />}
        </section>

        <section className="card p-4 xl:col-span-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold text-stone-900"><Icon name="calendar" size={18} />Upcoming Appointments</h2><Link to="/appointments" className="flex items-center gap-1 text-xs text-stone-600 hover:text-brand-700">View All <Icon name="arrowRight" size={14} /></Link></div>
          {upcoming.length ? <ul className="divide-y divide-brand-100/70">{upcoming.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-200 to-brand-400 text-xs font-semibold text-white">{a.patientName.split(' ').map((x) => x[0]).join('').slice(0, 2)}</span><div><Link to={`/patients/${a.patientId}`} className="text-sm font-medium text-stone-800 hover:underline">{a.patientName}</Link><div className="text-xs text-stone-500">{fmtTime(a.slot)} • {a.doctorName}</div></div></div>
              <span className="pill-token">Token #{a.token}</span>
            </li>))}</ul> : <Empty text="No upcoming appointments today." />}
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title="Bed occupancy by ward" actions={<Link to="/ipd" className="text-xs text-stone-600 hover:text-brand-700">Bed board →</Link>}>
          {occ.length ? <div className="space-y-3">{occ.map((w) => <div key={w.ward}><div className="flex justify-between text-sm"><span>{w.ward}</span><span className="text-stone-500">{w.occupied}/{w.total} · {w.available} free</span></div><div className="mt-1 h-2.5 rounded-full bg-brand-100" role="progressbar" aria-valuenow={w.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${w.ward} occupancy`}><div className="h-2.5 rounded-full bg-gradient-to-r from-brand-300 to-brand-600" style={{ width: `${w.pct}%` }} /></div></div>)}</div> : <Empty text="No wards or beds available." />}
        </Card>
        <Card title={`Operational alerts (${alerts.length})`}>
          {alerts.length ? <ul className="max-h-72 space-y-1 overflow-y-auto">{alerts.map((a, i) => <li key={i}><Link to={a.to} className="flex items-start gap-2 rounded-lg p-2 text-sm hover:bg-brand-50"><Badge>{a.type}</Badge><span>{a.text}</span></Link></li>)}</ul> : <Empty text="No operational alerts." />}
        </Card>
        <Card title="Doctors on duty">
          {doctors.length ? <ul className="divide-y divide-brand-100/70">{doctors.map((d) => { const n = db.appointments.filter((a) => a.date === TODAY && a.doctorId === d.id && a.status !== 'Cancelled').length; return <li key={d.id} className="flex items-center justify-between py-2 text-sm"><div><div className="font-medium">{d.name}</div><div className="text-xs text-stone-500">{d.dept}</div></div><div className="text-right"><Badge color={d.onDuty ? 'green' : 'gray'}>{d.onDuty ? 'On duty' : 'Off'}</Badge><div className="text-xs text-stone-500">{n} patients</div></div></li> })}</ul> : <Empty text="No doctors available." />}
        </Card>
      </div>
    </>
  )
}

export function MyDay() {
  const { user, db, TODAY } = useStore()
  const links = {
    doctor: [['/opd', 'Start consultations', db.appointments.filter((a) => a.doctorId === user.doctorId && ['Waiting', 'Booked', 'In consultation'].includes(a.status)).length + ' patients waiting'], ['/lab', 'Approve lab reports', db.labOrders.filter((o) => o.status === 'Completed' && o.approval === 'Pending').length + ' pending'], ['/ipd', 'IPD rounds', db.admissions.filter((a) => a.status === 'Admitted').length + ' in-patients']],
    nurse: [['/ipd', 'IPD patients & bed board', db.admissions.filter((a) => a.status === 'Admitted').length + ' admitted'], ['/opd', 'Record OPD vitals', 'Triage queue']],
    receptionist: [['/patients', 'Register patient', 'New / emergency'], ['/appointments', 'Appointments & tokens', db.appointments.filter((a) => a.date === TODAY).length + ' today'], ['/billing', 'OPD billing', 'Collect payments']],
    lab_technician: [['/lab', 'Lab worklist', db.labOrders.filter((o) => o.status !== 'Completed').length + ' open orders']],
    pharmacist: [['/pharmacy', 'Dispense prescriptions', db.prescriptions.filter((r) => !r.dispensed).length + ' pending'], ['/pharmacy', 'Stock & expiry', 'Alerts']],
    accountant: [['/billing', 'Invoices & payments', db.invoices.length + ' invoices'], ['/reports', 'Financial reports', 'Collections']],
    hr_manager: [['/hr', 'Staff & attendance', db.attendance.filter((a) => a.status === 'Present').length + ' present'], ['/hr', 'Leave approvals', db.leaveRequests.filter((l) => l.status === 'Pending').length + ' pending']],
  }[user.role] || []
  return (
    <>
      <PageHeader title={`Welcome, ${user.name}`} subtitle="Your workspace for today" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{links.map(([to, t, s]) => <Link key={t} to={to} className="card block p-5 transition hover:-translate-y-0.5 hover:ring-2 hover:ring-brand-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"><div className="font-semibold text-brand-900">{t}</div><div className="text-sm text-stone-500">{s}</div></Link>)}</div>
    </>
  )
}
