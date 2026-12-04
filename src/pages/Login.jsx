import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/store'
import { homeFor } from '../routes/nav'
import { isApiConfigured } from '../api/client'
import Icon from '../components/Icon'
import { HospitalArt, DoctorsArt } from './Dashboard'

const SHORT = { hospital_admin: 'Hosp. Admin', lab_technician: 'Lab Tech' }
const ROLE_ICONS = { super_admin: 'shield', hospital_admin: 'settings', doctor: 'stethoscope', nurse: 'heart', receptionist: 'calendar', lab_technician: 'flask', pharmacist: 'pill', accountant: 'card', hr_manager: 'team', patient: 'user' }

function Logo({ light }) {
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 40 40" className="h-11 w-11" aria-hidden><defs><linearGradient id="lgl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e3b46a" /><stop offset="1" stopColor="#9a672c" /></linearGradient></defs><path d="M15 4h10v11h11v10H25v11H15V25H4V15h11z" fill="url(#lgl)" /><path d="M20 13v14M13 20h14" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></svg>
      <div><div className={`text-2xl font-semibold leading-tight ${light ? 'text-white' : 'text-brand-900'}`}>MedCare</div><div className={`text-xs ${light ? 'text-brand-100' : 'text-stone-500'}`}>Hospital ERP</div></div>
    </div>
  )
}

export default function Login() {
  const { login, ROLES } = useStore(); const nav = useNavigate(); const api = isApiConfigured()
  const [role, setRole] = useState('super_admin'); const [username, setU] = useState(''); const [password, setP] = useState('')
  const [show, setShow] = useState(false); const [remember, setRemember] = useState(true); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [forgot, setForgot] = useState(false)
  useEffect(() => { document.title = 'Sign in · MedCare HMS' }, [])

  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (api) {
      if (!username.trim()) return setErr('Enter your username or email.')
      if (!password) return setErr('Enter your password.')
    }
    setBusy(true)
    try { const u = await login(api ? { username: username.trim(), password, role, remember } : { role, remember }); nav(homeFor(u.role)) }
    catch (e2) { setErr(e2.status === 401 ? 'Incorrect username or password.' : e2.message || 'Could not sign in. Please try again.') }
    finally { setBusy(false) }
  }

  return (
    <div className="min-h-screen p-3 sm:p-5 lg:grid lg:grid-cols-[1.1fr_1fr] lg:gap-5">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden rounded-[28px] p-10 lg:flex lg:flex-col" style={{ background: 'linear-gradient(155deg,#fbf1e2 0%,#f4d9b5 45%,#d9a560 100%)', boxShadow: '0 20px 50px -25px rgba(122,80,37,.55)' }}>
        <div className="flex items-start justify-between"><Logo /><div className="rounded-2xl border border-white/70 bg-white/60 px-4 py-2.5 text-center backdrop-blur"><Icon name="heart" size={20} className="mx-auto text-brand-600" /><div className="text-xs font-semibold text-brand-900">Better Care.</div><div className="text-[11px] text-brand-800">A Healthier Tomorrow.</div></div></div>
        <div className="mt-12 max-w-md">
          <h1 className="text-4xl font-semibold leading-tight text-stone-900">Advanced<br /><span className="text-brand-700">Healthcare Management</span></h1>
          <p className="mt-3 text-[15px] text-stone-700">One place for patients, appointments, OPD and IPD, laboratory, pharmacy, billing and staff.</p>
          <ul className="mt-6 space-y-3 text-sm text-stone-800">
            {[['users', 'Unified patient records with unique IDs'], ['calendar', 'Online booking, tokens and live queues'], ['flask', 'Lab, pharmacy and billing connected end to end']].map(([i, t]) => (
              <li key={t} className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/60 text-brand-700 ring-1 ring-white"><Icon name={i} size={18} /></span>{t}</li>
            ))}
          </ul>
        </div>
        <div className="pointer-events-none absolute -right-4 bottom-6 h-56 w-[62%]"><HospitalArt fade={false} /></div>
        <div className="relative z-10 mt-auto w-60"><DoctorsArt /></div>
      </aside>

      {/* Sign-in card */}
      <main className="flex min-h-[calc(100vh-24px)] items-center justify-center lg:min-h-0">
        <div className="w-full max-w-[480px]">
          <div className="mb-6 lg:hidden"><Logo /></div>
          <div className="card p-6 sm:p-8">
            <h2 className="text-2xl font-semibold text-stone-900">Welcome back <span aria-hidden>👋</span></h2>
            <p className="mt-1 text-sm text-stone-500">Sign in to MedCare Hospital Management System</p>

            {!api ? (
              <div className="mt-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-800"><Icon name="bolt" size={16} className="mt-0.5 shrink-0" /><span><b>Demo mode.</b> No backend is connected, so choose a role and sign in to explore with sample data. Any username and password are accepted.</span></div>
            ) : (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-900">
                <div className="flex items-center gap-2"><Icon name="bolt" size={16} className="shrink-0 text-emerald-700" /><span><b>PostgreSQL + Django API connected.</b> Sign in with your account or fill a seeded role account.</span></div>
                <button type="button" className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-800" onClick={() => { setU(role); setP('MedCare@2026'); setErr('') }}>Use {SHORT[role] || ROLES[role]}</button>
              </div>
            )}

            <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
              <fieldset>
                <legend className="label">{api ? 'Role (or quick-fill seeded user)' : 'Choose a role'}</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {Object.entries(ROLES).map(([k, v]) => (
                    <label key={k} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-xs transition focus-within:ring-2 focus-within:ring-brand-400 ${role === k ? 'border-brand-400 bg-gradient-to-b from-brand-50 to-brand-100 font-semibold text-brand-900 shadow-sm' : 'border-brand-100 bg-white/70 text-stone-600 hover:bg-white'}`}>
                      <input type="radio" name="role" value={k} checked={role === k} onChange={() => { setRole(k); if (api && (!username || Object.keys(ROLES).includes(username))) setU(k) }} className="sr-only" />
                      <Icon name={ROLE_ICONS[k]} size={16} className={role === k ? 'text-brand-700' : 'text-stone-400'} /><span className="truncate">{SHORT[k] || v}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="block"><span className="label">Username or email</span>
                <div className="flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-3 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-200">
                  <Icon name="user" size={18} className="text-stone-400" />
                  <input className="w-full bg-transparent py-2.5 text-sm outline-none" value={username} onChange={(e) => setU(e.target.value)} autoComplete="username" placeholder={api ? 'you@hospital.com' : 'Optional in demo mode'} />
                </div>
              </label>

              <label className="block"><span className="label">Password</span>
                <div className="flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-3 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-200">
                  <Icon name="shield" size={18} className="text-stone-400" />
                  <input className="w-full bg-transparent py-2.5 text-sm outline-none" type={show ? 'text' : 'password'} value={password} onChange={(e) => setP(e.target.value)} autoComplete="current-password" placeholder={api ? '••••••••' : 'Optional in demo mode'} />
                  <button type="button" className="rounded-md px-1.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
                </div>
              </label>

              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 text-stone-600"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={remember} onChange={(e) => setRemember(e.target.checked)} />Remember me</label>
                <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => setForgot(!forgot)} aria-expanded={forgot}>Forgot password?</button>
              </div>
              {forgot && <p role="status" className="rounded-lg bg-brand-50 px-3 py-2 text-xs text-stone-600">Password reset needs the backend email service. Until then, please contact your hospital administrator.</p>}

              {err && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}

              <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 py-3 text-sm font-semibold text-white shadow-md transition hover:from-brand-700 hover:to-brand-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:opacity-60" disabled={busy}>
                {busy ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />Signing in…</> : <>Sign in as {ROLES[role]} <Icon name="arrowRight" size={16} /></>}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-stone-500">Role-based menus here are for convenience only. Access is enforced by the hospital server.</p>
          </div>
          <p className="mt-4 text-center text-xs text-stone-400">© {new Date().getFullYear()} MedCare Hospital ERP · v1.0.0</p>
        </div>
      </main>
    </div>
  )
}
