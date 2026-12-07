import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/store'
import { homeFor } from '../routes/nav'
import { isApiConfigured } from '../api/client'
import Icon from '../components/Icon'
import hospitalTeamHero from '../assets/hospital-team-hero.jpg'

const SHORT = { hospital_admin: 'Hosp. Admin', lab_technician: 'Lab Tech' }
const ROLE_ICONS = {
  super_admin: 'shield',
  hospital_admin: 'settings',
  doctor: 'stethoscope',
  nurse: 'heart',
  receptionist: 'calendar',
  lab_technician: 'flask',
  pharmacist: 'pill',
  accountant: 'card',
  hr_manager: 'team',
  patient: 'user',
}

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="lgl" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e3b46a" />
            <stop offset="1" stopColor="#9a672c" />
          </linearGradient>
        </defs>
        <path d="M15 4h10v11h11v10H25v11H15V25H4V15h11z" fill="url(#lgl)" />
        <path d="M20 13v14M13 20h14" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <div>
        <div className="text-xl font-semibold leading-tight tracking-tight text-brand-900">MedCare</div>
        <div className="text-[11px] font-medium text-stone-500">Hospital ERP</div>
      </div>
    </div>
  )
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-5.9-2.7-5.9-6s2.6-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.2-4.8 9.2-7.3 0-.5-.1-.9-.1-1.3H12z" />
      <path fill="#34A853" d="M3.5 7.4l3.2 2.3C7.6 7.6 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 8.3 2.4 5.1 4.5 3.5 7.4z" />
      <path fill="#FBBC05" d="M12 21.6c2.5 0 4.7-.8 6.3-2.3l-2.9-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.1 4.9 5.3 8.8 5.3z" />
      <path fill="#4285F4" d="M21.2 14.3c.1-.4.1-.8.1-1.3h-9.3v3.9h5.4c-.3 1.3-1.1 2.4-2.1 3.1l2.9 2.4c1.7-1.6 3-4.1 3-8.1z" />
    </svg>
  )
}

export default function Login() {
  const { login, ROLES } = useStore()
  const nav = useNavigate()
  const api = isApiConfigured()

  const [role, setRole] = useState('super_admin')
  const [username, setU] = useState('')
  const [password, setP] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [forgot, setForgot] = useState(false)

  useEffect(() => {
    document.title = 'Sign in · MedCare HMS'
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    setInfo('')
    if (api) {
      if (!username.trim()) return setErr('Enter your username or email.')
      if (!password) return setErr('Enter your password.')
    }
    setBusy(true)
    try {
      const u = await login(api ? { username: username.trim(), password, role, remember } : { role, remember })
      nav(homeFor(u.role))
    } catch (e2) {
      setErr(e2.status === 401 ? 'Incorrect username or password.' : e2.message || 'Could not sign in. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const handleGoogle = () => {
    setErr('')
    if (api && import.meta.env.VITE_GOOGLE_AUTH_URL) {
      window.location.href = import.meta.env.VITE_GOOGLE_AUTH_URL
      return
    }
    setInfo('Google Sign-In requires backend OAuth configuration. Please use your MedCare credentials or select a role above.')
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center overflow-x-hidden p-4 sm:p-6 lg:p-8"
      style={{
        background:
          'radial-gradient(1000px 520px at 12% 8%, #fbe6c4 0%, transparent 60%), radial-gradient(900px 520px at 88% 92%, #f4d9b5 0%, transparent 60%), linear-gradient(150deg, #fdf8f0 0%, #f8ead6 100%)',
      }}
    >
      <div className="mx-auto grid w-full max-w-[1320px] items-stretch gap-6 lg:grid-cols-[58%_42%] lg:gap-8">
        {/* Left Hero Section */}
        <section className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-[#fdf8f0]/80 p-6 shadow-[0_20px_50px_-24px_rgba(122,80,37,0.25)] backdrop-blur-sm sm:p-8">
          {/* Top Brand Header + Badge */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Logo />
            <div className="flex items-center gap-2.5 rounded-2xl border border-brand-100 bg-white/90 px-3.5 py-2 shadow-sm">
              <Icon name="heart" size={16} className="shrink-0 text-brand-600" />
              <div className="leading-tight">
                <div className="text-xs font-semibold text-brand-900">Better Care.</div>
                <div className="text-[11px] text-stone-500">A Healthier Tomorrow.</div>
              </div>
            </div>
          </div>

          {/* Editorial Hospital Team Photography */}
          <div className="my-5 overflow-hidden rounded-2xl border border-brand-100/80 bg-brand-50 shadow-[0_18px_40px_-18px_rgba(122,80,37,0.28)]">
            <img
              src={hospitalTeamHero}
              alt="Medical specialists in a modern hospital lobby"
              className="h-52 w-full object-cover object-top sm:h-64 lg:h-[260px] xl:h-[290px]"
            />
          </div>

          {/* Hero Copy & Feature Rows */}
          <div>
            <h1 className="text-2xl font-semibold leading-tight tracking-tight text-brand-900 sm:text-3xl xl:text-[34px]">
              Advanced <span className="text-brand-600">Healthcare Management</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-600">
              One integrated platform to manage patients, doctors, appointments, OPD, IPD, laboratory, pharmacy, billing and hospital staff.
            </p>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
              {[
                ['users', 'Unified Patient Records'],
                ['calendar', 'Smart Appointments & Queue Management'],
                ['flask', 'Integrated Hospital Operations'],
              ].map(([icon, label]) => (
                <div key={label} className="flex items-center gap-2.5 rounded-xl border border-brand-100/80 bg-white/75 px-3 py-2.5">
                  <span className="icon-tile h-8 w-8 shrink-0">
                    <Icon name={icon} size={16} />
                  </span>
                  <span className="text-xs font-medium leading-snug text-stone-700">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right Login Panel */}
        <main className="flex items-center justify-center">
          <div className="w-full max-w-[440px] rounded-[24px] border border-brand-100 bg-white p-6 shadow-[0_22px_50px_-20px_rgba(122,80,37,0.24)] sm:p-7">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-brand-900">Welcome Back</h2>
              <p className="mt-1 text-sm text-stone-500">Sign in to your MedCare account.</p>
            </div>

            {!api && (
              <div className="mt-3.5 flex gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-[11px] text-brand-800">
                <Icon name="bolt" size={14} className="mt-0.5 shrink-0 text-brand-600" />
                <span><b>Demo mode.</b> Choose a role and sign in. Any username and password are accepted.</span>
              </div>
            )}

            <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
              <fieldset>
                <legend className="label">{api ? 'Sign in as' : 'Choose a role'}</legend>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {Object.entries(ROLES).map(([k, v]) => (
                    <label
                      key={k}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11.5px] transition focus-within:ring-2 focus-within:ring-brand-400 ${
                        role === k
                          ? 'border-brand-400 bg-gradient-to-b from-brand-50 to-brand-100 font-semibold text-brand-900 shadow-sm'
                          : 'border-brand-100 bg-brand-50/40 text-stone-600 hover:bg-brand-50'
                      }`}
                    >
                      <input type="radio" name="role" value={k} checked={role === k} onChange={() => setRole(k)} className="sr-only" />
                      <Icon name={ROLE_ICONS[k]} size={14} className={role === k ? 'text-brand-700' : 'text-stone-400'} />
                      <span className="truncate">{SHORT[k] || v}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="block">
                <span className="label">Email or Username</span>
                <div className="flex items-center gap-2.5 rounded-xl border border-brand-200/80 bg-brand-50/35 px-3 transition focus-within:border-brand-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-200">
                  <Icon name="user" size={17} className="text-brand-600" />
                  <input
                    className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-stone-400"
                    value={username}
                    onChange={(e) => setU(e.target.value)}
                    autoComplete="username"
                    placeholder={api ? 'you@hospital.com' : 'Optional in demo mode'}
                  />
                </div>
              </label>

              <label className="block">
                <span className="label">Password</span>
                <div className="flex items-center gap-2.5 rounded-xl border border-brand-200/80 bg-brand-50/35 px-3 transition focus-within:border-brand-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-200">
                  <Icon name="shield" size={17} className="text-brand-600" />
                  <input
                    className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-stone-400"
                    type={show ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setP(e.target.value)}
                    autoComplete="current-password"
                    placeholder={api ? '••••••••' : 'Optional in demo mode'}
                  />
                  <button
                    type="button"
                    className="rounded-md px-1.5 py-1 text-xs font-medium text-brand-700 transition hover:bg-brand-100/60"
                    onClick={() => setShow(!show)}
                    aria-pressed={show}
                  >
                    {show ? 'Hide' : 'Show'}
                  </button>
                </div>
              </label>

              <div className="flex items-center justify-between text-xs sm:text-sm">
                <label className="flex cursor-pointer items-center gap-2 text-stone-600">
                  <input type="checkbox" className="h-4 w-4 rounded accent-brand-600" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                  Remember me
                </label>
                <button
                  type="button"
                  className="font-medium text-brand-700 hover:underline"
                  onClick={() => { setForgot(!forgot); setInfo('') }}
                  aria-expanded={forgot}
                >
                  Forgot Password?
                </button>
              </div>

              {forgot && (
                <p role="status" className="rounded-lg bg-brand-50 px-3 py-2 text-xs text-stone-600">
                  Password reset needs the backend email service. Until then, please contact your hospital administrator.
                </p>
              )}

              {err && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
              {info && <p role="status" className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs text-brand-800">{info}</p>}

              <button
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 py-2.5 text-sm font-semibold text-white shadow-md transition hover:from-brand-700 hover:to-brand-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:opacity-60"
                disabled={busy}
              >
                {busy ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Signing in…
                  </>
                ) : (
                  <>
                    Sign In
                    <Icon name="arrowRight" size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="my-3.5 flex items-center gap-3 text-xs text-stone-400">
              <span className="h-px flex-1 bg-brand-100" />
              <span>or</span>
              <span className="h-px flex-1 bg-brand-100" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-brand-200 bg-white py-2.5 text-sm font-medium text-stone-700 transition hover:bg-brand-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
            >
              <GoogleLogo />
              Continue with Google
            </button>

            <p className="mt-4 text-center text-xs text-stone-500">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                className="font-semibold text-brand-700 hover:underline"
                onClick={() => setInfo('Please contact your Hospital Administrator to create a staff or patient account.')}
              >
                Contact Admin
              </button>
            </p>
          </div>
        </main>
      </div>
    </div>
  )
}
