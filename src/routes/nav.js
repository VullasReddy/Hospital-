// Role-aware navigation. Frontend checks are for usability only — the Django API must enforce authorization.
const ADMIN = ['super_admin', 'hospital_admin']
export const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: 'home', roles: [...ADMIN] },
  { to: '/my-day', label: 'My Workspace', icon: 'note', roles: ['doctor', 'nurse', 'receptionist', 'lab_technician', 'pharmacist', 'accountant', 'hr_manager'] },
  { to: '/patients', label: 'Patient Management', icon: 'users', roles: [...ADMIN, 'doctor', 'nurse', 'receptionist'] },
  { to: '/doctors', label: 'Doctor Management', icon: 'user', roles: [...ADMIN, 'doctor', 'receptionist'] },
  { to: '/appointments', label: 'Appointment Management', icon: 'calendar', roles: [...ADMIN, 'doctor', 'receptionist'] },
  { to: '/opd', label: 'OPD Management', icon: 'opd', roles: [...ADMIN, 'doctor', 'nurse', 'receptionist'] },
  { to: '/ipd', label: 'IPD Management', icon: 'bed', roles: [...ADMIN, 'doctor', 'nurse', 'receptionist'] },
  { to: '/lab', label: 'Laboratory Management', icon: 'flask', roles: [...ADMIN, 'doctor', 'lab_technician'] },
  { to: '/pharmacy', label: 'Pharmacy Management', icon: 'pill', roles: [...ADMIN, 'pharmacist', 'accountant'] },
  { to: '/billing', label: 'Billing & Finance', icon: 'card', roles: [...ADMIN, 'accountant', 'receptionist'] },
  { to: '/hr', label: 'Staff & HR Management', icon: 'team', roles: [...ADMIN, 'hr_manager'] },
  { to: '/reports', label: 'Reports & Analytics', icon: 'chart', roles: [...ADMIN, 'accountant', 'hr_manager', 'doctor'] },
  { to: '/notifications', label: 'Notifications', icon: 'bell', roles: ['super_admin', 'hospital_admin', 'doctor', 'nurse', 'receptionist', 'lab_technician', 'pharmacist', 'accountant', 'hr_manager'] },
  { to: '/settings', label: 'Settings', icon: 'settings', roles: [...ADMIN] },
  { to: '/portal', label: 'My Health', icon: 'heart', roles: ['patient'] },
]
export const canAccess = (role, path) => NAV.some((n) => path.startsWith(n.to) && n.roles.includes(role))
export const homeFor = (role) => (role === 'patient' ? '/portal' : ADMIN.includes(role) ? '/dashboard' : '/my-day')
