import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store/store'
import Icon, { emojiToIcon } from './Icon'

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })

export function PageHeader({ title, subtitle, actions }) {
  useEffect(() => { document.title = `${title} · MedCare HMS` }, [title])
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-xl font-semibold text-brand-900 sm:text-2xl">{title}</h1>{subtitle && <p className="text-sm text-stone-500">{subtitle}</p>}</div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export const Card = ({ title, actions, children, className = '' }) => (
  <section className={`card p-4 ${className}`}>
    {(title || actions) && <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold text-brand-900">{title}</h2>{actions}</div>}
    {children}
  </section>
)

const tone = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200', red: 'bg-red-50 text-red-700 ring-red-200', amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200', gray: 'bg-stone-100 text-stone-600 ring-stone-200', brand: 'bg-brand-100 text-brand-800 ring-brand-200', purple: 'bg-violet-50 text-violet-700 ring-violet-200',
}
const statusTone = {
  Active: 'green', Completed: 'green', Approved: 'green', Available: 'green', Present: 'green', Paid: 'green', Received: 'green', Settled: 'green', Dispensed: 'green', Discharged: 'gray',
  Booked: 'blue', Ordered: 'blue', Collected: 'blue', 'In process': 'purple', 'In consultation': 'purple', Reserved: 'purple',
  Waiting: 'amber', Pending: 'amber', 'Pending approval': 'amber', Cleaning: 'amber', 'Partially paid': 'amber', 'On leave': 'amber', 'Pre-auth approved': 'blue', 'Claim submitted': 'purple',
  Cancelled: 'red', Rejected: 'red', Expired: 'red', Absent: 'red', Unpaid: 'red', Occupied: 'red', Admitted: 'brand', 'Low stock': 'amber', Emergency: 'red',
}
export const Badge = ({ children, color }) => <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${tone[color || statusTone[children] || 'gray']}`}>{children}</span>

export function Table({ columns, rows, empty = 'No records found.', rowKey = 'id', onRowClick }) {
  if (!rows?.length) return <Empty text={empty} />
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <table className="min-w-full">
        <thead><tr>{columns.map((c) => <th key={c.key || c.label} scope="col" className="th">{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r[rowKey] ?? i} className={onRowClick ? 'cursor-pointer hover:bg-brand-50' : ''} onClick={onRowClick ? () => onRowClick(r) : undefined}>
              {columns.map((c) => <td key={c.key || c.label} className="td">{c.render ? c.render(r) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Pager({ page, total, size, onPage }) {
  const pages = Math.max(1, Math.ceil(total / size))
  return (
    <div className="mt-3 flex items-center justify-between text-sm text-stone-500">
      <span>{total} records · page {page} of {pages}</span>
      <div className="flex gap-2"><button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button><button className="btn-outline btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button></div>
    </div>
  )
}

export const Empty = ({ text = 'Nothing here yet.' }) => <div className="rounded-xl border border-dashed border-brand-200 p-8 text-center text-sm text-stone-500">{text}</div>
export const Loading = ({ text = 'Loading…' }) => <div role="status" className="flex items-center gap-2 p-6 text-sm text-stone-500"><span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-300 border-t-brand-700" />{text}</div>
export const ErrorBox = ({ error }) => error ? <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null

export function Field({ label, error, children, className = '' }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}{error && <span className="mt-1 block text-xs text-red-600">{error}</span>}</label>
}
export const Input = (p) => <input className="input" {...p} />
export const Select = ({ options, placeholder, ...p }) => (
  <select className="input" {...p}>{placeholder && <option value="">{placeholder}</option>}{options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}</select>
)
export const Textarea = (p) => <textarea className="input min-h-[80px]" {...p} />

export function Modal({ open, title, onClose, children, footer, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement; ref.current?.querySelector('input,select,textarea,button')?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey); return () => { window.removeEventListener('keydown', onKey); prev?.focus?.() }
  }, [open])
  if (!open) return null
  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-brand-100 px-5 py-3"><h2 className="font-semibold text-brand-900">{title}</h2><button className="btn-outline btn-sm" onClick={onClose} aria-label="Close dialog">✕</button></div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-brand-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

export function Confirm({ open, title = 'Please confirm', message, confirmLabel = 'Confirm', danger, onConfirm, onClose, children }) {
  return (
    <Modal open={open} title={title} onClose={onClose} footer={<><button className="btn-outline" onClick={onClose}>Go back</button><button className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm}>{confirmLabel}</button></>}>
      <p className="text-sm text-stone-600">{message}</p>{children}
    </Modal>
  )
}

export function Stat({ label, value, sub, icon }) {
  const name = emojiToIcon[icon] || icon
  return (
    <div className="card flex items-center gap-3 p-4">
      <div className="icon-tile h-11 w-11 shrink-0"><Icon name={name} size={20} /></div>
      <div className="min-w-0"><div className="truncate text-xs text-stone-500">{label}</div><div className="text-xl font-semibold text-brand-900">{value}</div>{sub && <div className="text-xs text-stone-500">{sub}</div>}</div>
    </div>
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="no-print mb-4 flex gap-1 overflow-x-auto rounded-xl bg-brand-100/60 p-1">
      {tabs.map((t) => <button key={t} role="tab" aria-selected={value === t} onClick={() => onChange(t)} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${value === t ? 'bg-white text-brand-900 shadow-sm' : 'text-brand-700 hover:bg-white/60'}`}>{t}</button>)}
    </div>
  )
}

export function Toasts() {
  const { toasts } = useStore()
  return <div aria-live="polite" className="no-print fixed bottom-4 right-4 z-[60] flex flex-col gap-2">{toasts.map((t) => <div key={t.id} className={`rounded-lg px-4 py-2.5 text-sm text-white shadow-lg ${t.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'}`}>{t.msg}</div>)}</div>
}

import { isApiConfigured } from '../api/client'
export const DemoNote = ({ children = 'Sample data for demonstration only — not real patient information.' }) => (isApiConfigured() ? null : <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">⚠ {children}</div>)

export function useForm(initial, validate) {
  const [values, setValues] = useState(initial); const [errors, setErrors] = useState({})
  const bind = (k) => ({ value: values[k] ?? '', onChange: (e) => setValues((v) => ({ ...v, [k]: e.target.value })), 'aria-invalid': !!errors[k] })
  const check = () => { const e = validate ? validate(values) : {}; setErrors(e); return Object.keys(e).length === 0 }
  return { values, setValues, errors, bind, check, reset: () => { setValues(initial); setErrors({}) } }
}

// Run an async action with loading + toast feedback.
export function useAction() {
  const { toast } = useStore(); const [busy, setBusy] = useState(false)
  const run = async (fn, success) => { setBusy(true); try { const r = await fn(); success && toast(success); return r } catch (e) { toast(e.message || 'Something went wrong', 'error'); throw e } finally { setBusy(false) } }
  return [run, busy]
}

export const Barcode = ({ value }) => (
  <svg viewBox="0 0 160 40" className="h-10 w-40" role="img" aria-label={`Barcode ${value}`}>
    {[...value].flatMap((ch, i) => { const c = ch.charCodeAt(0); return [0, 1, 2].map((j) => <rect key={`${i}-${j}`} x={i * 16 + j * 5} y="0" width={((c >> j) & 1) + 1.2} height="32" fill="#222" />) })}
    <text x="80" y="39" fontSize="7" textAnchor="middle">{value}</text>
  </svg>
)

export function QrBox({ value }) {
  const cells = Array.from({ length: 121 }, (_, i) => (value.charCodeAt(i % value.length) * (i + 7)) % 3 === 0)
  return <svg viewBox="0 0 11 11" className="h-20 w-20" role="img" aria-label={`QR placeholder for ${value}`}>{cells.map((on, i) => on && <rect key={i} x={i % 11} y={Math.floor(i / 11)} width="1" height="1" />)}</svg>
}

export const PrintButton = () => <button className="btn-outline no-print" onClick={() => window.print()}>🖨 Print</button>

export function downloadCsv(name, rows) {
  if (!rows.length) return
  const keys = Object.keys(rows[0]); const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = [keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = name; a.click()
}

export const Letterhead = ({ title }) => {
  const { hospitalProfile } = useStore()
  return <div className="mb-4 flex items-start justify-between border-b-2 border-brand-600 pb-3"><div><div className="text-lg font-bold text-brand-800">✚ {hospitalProfile.name}</div><div className="text-xs text-stone-500">{hospitalProfile.address} · {hospitalProfile.phone}</div></div><div className="text-right text-sm font-semibold uppercase text-brand-700">{title}</div></div>
}
