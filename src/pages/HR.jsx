import { useState } from 'react'
import { useStore } from '../store/store'
import { PageHeader, Card, Badge, Select, Input, Field, Modal, Confirm, Letterhead, PrintButton, inr, Table, Tabs, DemoNote, Stat } from '../components/ui'

export const salary = (e) => { const hra = Math.round(e.basic * 0.4), da = Math.round(e.basic * 0.1), gross = e.basic + hra + da; const pf = Math.round(Math.min(e.basic, 15000) * 0.12), esi = gross <= 21000 ? Math.round(gross * 0.0075) : 0, tds = gross > 100000 ? Math.round(gross * 0.1) : 0; return { basic: e.basic, hra, da, gross, pf, esi, tds, net: gross - pf - esi - tds } }

export function Payslip({ emp, open, onClose }) {
  if (!emp) return null; const s = salary(emp); const month = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  return (
    <Modal open={open} onClose={onClose} wide title="Payslip preview" footer={<PrintButton />}>
      <div className="print-area text-sm"><Letterhead title={`Payslip · ${month}`} />
        <div className="mb-3 grid gap-1 sm:grid-cols-2"><div><b>Employee:</b> {emp.name} ({emp.id})</div><div><b>Designation:</b> {emp.designation}</div><div><b>Department:</b> {emp.dept}</div><div><b>Joined:</b> {emp.joined}</div></div>
        <div className="grid gap-4 sm:grid-cols-2"><div><h3 className="font-semibold">Earnings</h3>{[['Basic', s.basic], ['HRA', s.hra], ['DA', s.da]].map(([k, v]) => <div key={k} className="flex justify-between"><span>{k}</span><span>{inr(v)}</span></div>)}<div className="flex justify-between border-t font-semibold"><span>Gross</span><span>{inr(s.gross)}</span></div></div>
          <div><h3 className="font-semibold">Deductions</h3>{[['PF', s.pf], ['ESI', s.esi], ['TDS', s.tds]].map(([k, v]) => <div key={k} className="flex justify-between"><span>{k}</span><span>{inr(v)}</span></div>)}<div className="flex justify-between border-t font-semibold"><span>Total</span><span>{inr(s.pf + s.esi + s.tds)}</span></div></div></div>
        <div className="mt-4 rounded-lg bg-brand-50 p-3 text-right text-base font-bold">Net pay: {inr(s.net)}</div>
        <p className="mt-2 text-xs text-stone-500">Demo calculation using simplified rules — final payroll rules must come from the backend/HR policy.</p>
      </div>
    </Modal>
  )
}

export default function HR() {
  const { db, employees, roster, actions } = useStore()
  const [tab, setTab] = useState('Employees'); const [q, setQ] = useState(''); const [emp, setEmp] = useState(null); const [slip, setSlip] = useState(null); const [decide, setDecide] = useState(null); const [lv, setLv] = useState(null)
  const rows = employees.filter((e) => !q || `${e.name} ${e.designation} ${e.dept}`.toLowerCase().includes(q.toLowerCase()))
  const shiftColor = { Morning: 'blue', Evening: 'amber', Night: 'purple', Off: 'gray' }
  return (
    <>
      <PageHeader title="Staff & HR" subtitle="Employees, attendance, rosters, leave and payroll" actions={<button className="btn-primary" onClick={() => setLv({ employeeId: '', type: 'Casual', from: '', to: '', reason: '' })}>+ Leave application</button>} />
      <DemoNote>Demo staff records — fictional names and salary figures.</DemoNote>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4"><Stat icon="👥" label="Employees" value={employees.length} /><Stat icon="✅" label="Present today" value={db.attendance.filter((a) => a.status === 'Present').length} /><Stat icon="🌴" label="On leave" value={db.attendance.filter((a) => a.status === 'On leave').length} /><Stat icon="📝" label="Pending leave requests" value={db.leaveRequests.filter((l) => l.status === 'Pending').length} /></div>
      <Tabs tabs={['Employees', 'Attendance', 'Shift roster', 'Leave', 'Payroll']} value={tab} onChange={setTab} />
      {tab === 'Employees' && <Card><input className="input mb-3" aria-label="Search staff" placeholder="Search staff" value={q} onChange={(e) => setQ(e.target.value)} /><Table rows={rows} empty="No employees found." onRowClick={setEmp} columns={[{ label: 'ID', key: 'id' }, { label: 'Name', key: 'name' }, { label: 'Designation', key: 'designation' }, { label: 'Department', key: 'dept' }, { label: 'Joined', key: 'joined' }, { label: 'Leave balance', key: 'leaveBalance' }]} /></Card>}
      {tab === 'Attendance' && <Card title={`Attendance · ${new Date().toLocaleDateString('en-IN')}`}><Table rowKey="employeeId" rows={db.attendance} empty="No attendance records found." columns={[{ label: 'Employee', key: 'name' }, { label: 'In time', key: 'inTime' }, { label: 'Status', render: (a) => <Badge>{a.status}</Badge> }, { label: 'Mark', render: (a) => <Select aria-label={`Attendance for ${a.name}`} options={['Present', 'Absent', 'On leave']} value={a.status} onChange={(e) => actions.markAttendance(a.employeeId, e.target.value)} /> }]} /><p className="mt-2 text-xs text-stone-500">Biometric integration requires a backend device service; manual marking shown here.</p></Card>}
      {tab === 'Shift roster' && <Card title="This week's duty roster"><Table rowKey="employeeId" rows={roster} empty="No shift roster available." columns={[{ label: 'Staff', key: 'name' }, ...['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, i) => ({ label: d, render: (r) => <Badge color={shiftColor[r.week[i]]}>{r.week[i]}</Badge> }))]} /></Card>}
      {tab === 'Leave' && <Card><Table rows={db.leaveRequests} empty="No leave requests found." columns={[{ label: 'Employee', key: 'name' }, { label: 'Type', key: 'type' }, { label: 'From', key: 'from' }, { label: 'To', key: 'to' }, { label: 'Reason', key: 'reason' }, { label: 'Status', render: (l) => <Badge>{l.status}</Badge> }, { label: '', render: (l) => l.status === 'Pending' && <div className="flex gap-1"><button className="btn-primary btn-sm" onClick={() => setDecide({ l, s: 'Approved' })}>Approve</button><button className="btn-outline btn-sm" onClick={() => setDecide({ l, s: 'Rejected' })}>Reject</button></div> }]} /></Card>}
      {tab === 'Payroll' && <Card title="Payroll register (current month)"><Table rows={employees.map((e) => ({ ...e, s: salary(e) }))} empty="No payroll records found." columns={[{ label: 'Employee', key: 'name' }, { label: 'Basic', render: (e) => inr(e.s.basic) }, { label: 'Gross', render: (e) => inr(e.s.gross) }, { label: 'PF', render: (e) => inr(e.s.pf) }, { label: 'ESI', render: (e) => inr(e.s.esi) }, { label: 'TDS', render: (e) => inr(e.s.tds) }, { label: 'Net', render: (e) => <b>{inr(e.s.net)}</b> }, { label: '', render: (e) => <button className="btn-outline btn-sm" onClick={() => setSlip(e)}>Payslip</button> }]} /></Card>}
      <Modal open={!!emp} title={emp?.name} onClose={() => setEmp(null)} footer={<button className="btn-outline" onClick={() => { setSlip(emp); setEmp(null) }}>View payslip</button>}>
        {emp && <dl className="grid gap-2 text-sm sm:grid-cols-2">{[['Employee ID', emp.id], ['Designation', emp.designation], ['Department', emp.dept], ['Qualification', emp.qualification], ['Joined', emp.joined], ['Phone', emp.phone], ['Leave balance', `${emp.leaveBalance} days`], ['Salary structure', `Basic ${inr(emp.basic)} + HRA 40% + DA 10%`]].map(([k, v]) => <div key={k}><dt className="text-xs text-stone-500">{k}</dt><dd>{v}</dd></div>)}</dl>}
      </Modal>
      <Payslip open={!!slip} emp={slip} onClose={() => setSlip(null)} />
      <Confirm open={!!decide} title={`${decide?.s === 'Approved' ? 'Approve' : 'Reject'} leave?`} message={`${decide?.l.name}: ${decide?.l.type} leave ${decide?.l.from} → ${decide?.l.to}`} danger={decide?.s === 'Rejected'} onClose={() => setDecide(null)} onConfirm={() => { actions.decideLeave(decide.l.id, decide.s); setDecide(null) }} />
      <Modal open={!!lv} title="Leave application" onClose={() => setLv(null)} footer={<button className="btn-primary" disabled={!lv?.employeeId || !lv?.from || !lv?.to || lv?.to < lv?.from} onClick={() => { const e = employees.find((x) => x.id === lv.employeeId); actions.applyLeave({ ...lv, name: e.name }); setLv(null); setTab('Leave') }}>Submit</button>}>
        {lv && <div className="grid gap-3 sm:grid-cols-2"><Field label="Employee" className="sm:col-span-2"><Select placeholder="Select" options={employees.map((e) => ({ value: e.id, label: e.name }))} value={lv.employeeId} onChange={(e) => setLv({ ...lv, employeeId: e.target.value })} /></Field><Field label="Type"><Select options={['Casual', 'Sick', 'Earned']} value={lv.type} onChange={(e) => setLv({ ...lv, type: e.target.value })} /></Field><Field label="Reason"><Input value={lv.reason} onChange={(e) => setLv({ ...lv, reason: e.target.value })} /></Field><Field label="From"><Input type="date" value={lv.from} onChange={(e) => setLv({ ...lv, from: e.target.value })} /></Field><Field label="To" error={lv.to && lv.to < lv.from ? 'End date is before start' : ''}><Input type="date" value={lv.to} onChange={(e) => setLv({ ...lv, to: e.target.value })} /></Field></div>}
      </Modal>
    </>
  )
}
