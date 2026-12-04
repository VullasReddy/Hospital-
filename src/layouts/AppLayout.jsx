import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate, Navigate, useLocation } from 'react-router-dom'
import { useStore } from '../store/store'
import { NAV, canAccess, homeFor } from '../routes/nav'
import { Toasts, Loading } from '../components/ui'
import Icon from '../components/Icon'
import { isApiConfigured } from '../api/client'

const initials = (n) => n.replace('Dr. ', '').split(' ').map((x) => x[0]).slice(0, 2).join('')

export default function AppLayout() {
  const { user, logout, ROLES, db, ready } = useStore(); const nav = useNavigate(); const loc = useLocation()
  const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const [menu, setMenu] = useState(false); const searchRef = useRef(null)
  useEffect(() => { const k = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); searchRef.current?.focus() } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [])
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  if (!canAccess(user.role, loc.pathname)) return <Navigate to={homeFor(user.role)} replace />
  const items = NAV.filter((n) => n.roles.includes(user.role))
  const unread = db.notifications.filter((n) => !n.read).length
  const search = (e) => {
    e.preventDefault(); const t = q.trim().toLowerCase(); if (!t) return
    const mod = items.find((n) => n.label.toLowerCase().includes(t))
    nav(mod ? mod.to : `/patients?q=${encodeURIComponent(q.trim())}`); setQ('')
  }
  const Side = (
    <nav aria-label="Main" className="flex h-full flex-col p-4">
      <div className="mb-6 flex items-center gap-3 px-1 pt-1">
        <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e3b46a" /><stop offset="1" stopColor="#9a672c" /></linearGradient></defs><path d="M15 4h10v11h11v10H25v11H15V25H4V15h11z" fill="url(#lg)" /><path d="M20 13v14M13 20h14" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></svg>
        <div><div className="text-xl font-semibold leading-tight text-brand-900">MedCare</div><div className="text-xs text-stone-500">Hospital ERP</div></div>
      </div>
      <div className="space-y-1">
        {items.map((n) => (
          <NavLink key={n.to} to={n.to} onClick={() => setOpen(false)} className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${isActive ? 'border border-brand-200 bg-gradient-to-r from-brand-100 to-brand-50 font-semibold text-brand-900 shadow-sm' : 'text-stone-600 hover:bg-white/60'}`}>
            {({ isActive }) => <><Icon name={n.icon} size={19} className={isActive ? 'text-brand-700' : 'text-stone-500'} /><span className="flex-1 truncate whitespace-nowrap">{n.label}</span>{!['/dashboard', '/my-day', '/portal', '/notifications', '/reports', '/settings'].includes(n.to) && <Icon name="chevronRight" size={15} className="text-stone-400" />}</>}
          </NavLink>
        ))}
      </div>
      <div className="mt-auto pt-6">
        <div className="relative overflow-hidden rounded-2xl border border-white/70 bg-gradient-to-b from-white/80 to-brand-100/80 p-4 text-center">
          <Icon name="heart" size={26} className="mx-auto mb-1 text-brand-500" />
          <div className="text-sm font-semibold text-brand-900">Better Care.</div>
          <div className="text-sm text-brand-800">A Healthier Tomorrow.</div>
          <svg viewBox="0 0 200 30" className="mt-2 w-full" aria-hidden><path d="M0 20 C40 5, 70 30, 110 15 S170 10, 200 18 V30 H0Z" fill="#efd3a6" opacity=".7" /></svg>
        </div>
        <div className="mt-3 text-center text-xs text-stone-400">v1.0.0 · {isApiConfigured() ? 'API mode' : 'Demo mode'}</div>
      </div>
    </nav>
  )
  return (
    <div className="min-h-screen lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">Skip to content</a>
      <aside className="no-print hidden w-[280px] shrink-0 border-r border-white/60 bg-gradient-to-b from-[#fdf5e9]/90 to-[#f8ead6]/90 backdrop-blur lg:block"><div className="sticky top-0 h-screen overflow-y-auto">{Side}</div></aside>
      {open && <div className="no-print fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} /><aside className="absolute left-0 top-0 h-full w-72 overflow-y-auto bg-[#fdf5e9]">{Side}</aside></div>}
      <div className="min-w-0 flex-1">
        <header className="no-print sticky top-0 z-30 flex items-center gap-3 px-4 py-3 backdrop-blur-md sm:px-6">
          <button className="btn-outline btn-sm lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" size={18} /></button>
          {user.role !== 'patient' && (
            <form onSubmit={search} className="hidden max-w-xl flex-1 sm:block" role="search">
              <label className="sr-only" htmlFor="gs">Search patients, doctors or modules</label>
              <div className="flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-4 py-2 shadow-sm focus-within:ring-2 focus-within:ring-brand-300">
                <Icon name="search" size={18} className="text-stone-400" />
                <input ref={searchRef} id="gs" className="w-full bg-transparent text-sm outline-none placeholder:text-stone-400" placeholder="Search patients, doctors, or modules..." value={q} onChange={(e) => setQ(e.target.value)} />
                <kbd className="hidden whitespace-nowrap text-xs text-stone-400 md:block">(Ctrl + K)</kbd>
              </div>
            </form>
          )}
          <div className="ml-auto flex items-center gap-4">
            {user.role !== 'patient' && <NavLink to="/notifications" className="relative grid h-10 w-10 place-items-center rounded-full border border-white/80 bg-white/80 shadow-sm hover:bg-white" aria-label={`Notifications, ${unread} unread`}><Icon name="bell" size={19} />{unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand-600 px-1 text-[10px] text-white">{unread}</span>}</NavLink>}
            <div className="relative">
              <button className="flex items-center gap-3 rounded-full py-1 pl-1 pr-2 hover:bg-white/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-haspopup="menu">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-300 to-brand-600 text-sm font-semibold text-white ring-2 ring-white">{initials(user.name)}</span>
                <span className="hidden text-left leading-tight sm:block"><span className="block text-sm font-semibold text-brand-900">{user.role === 'super_admin' || user.role === 'hospital_admin' ? `Dr. ${user.name}` : user.name}</span><span className="block text-xs text-stone-500">{user.role === 'super_admin' ? 'Administrator' : ROLES[user.role]}{user.demo ? ' · demo' : ''}</span></span>
                <Icon name="chevronDown" size={16} className="text-stone-500" />
              </button>
              {menu && <div role="menu" className="card absolute right-0 mt-2 w-48 p-1"><button role="menuitem" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-brand-50" onClick={() => { logout(); nav('/login') }}><Icon name="logout" size={16} />Log out</button></div>}
            </div>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-[1440px] px-4 pb-8 sm:px-6">{ready ? <Outlet /> : <Loading text="Loading hospital database…" />}</main>
      </div>
      <Toasts />
    </div>
  )
}
