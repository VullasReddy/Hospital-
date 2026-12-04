import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter as BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './index.css'
import { StoreProvider, useStore } from './store/store'
import { homeFor } from './routes/nav'
import AppLayout from './layouts/AppLayout'
import Login from './pages/Login'
import Dashboard, { MyDay } from './pages/Dashboard'
import Patients, { PatientProfile } from './pages/Patients'
import Doctors, { DoctorProfile } from './pages/Doctors'
import Appointments from './pages/Appointments'
import OPD from './pages/OPD'
import IPD from './pages/IPD'
import Lab from './pages/Lab'
import Pharmacy from './pages/Pharmacy'
import Billing from './pages/Billing'
import HR from './pages/HR'
import Portal from './pages/Portal'
import { Reports, Notifications, Settings } from './pages/Misc'

function Home() { const { user } = useStore(); return <Navigate to={user ? homeFor(user.role) : '/login'} replace /> }

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/my-day" element={<MyDay />} />
            <Route path="/patients" element={<Patients />} />
            <Route path="/patients/:id" element={<PatientProfile />} />
            <Route path="/doctors" element={<Doctors />} />
            <Route path="/doctors/:id" element={<DoctorProfile />} />
            <Route path="/appointments" element={<Appointments />} />
            <Route path="/opd" element={<OPD />} />
            <Route path="/ipd" element={<IPD />} />
            <Route path="/lab" element={<Lab />} />
            <Route path="/pharmacy" element={<Pharmacy />} />
            <Route path="/billing" element={<Billing />} />
            <Route path="/hr" element={<HR />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/portal" element={<Portal />} />
          </Route>
          <Route path="*" element={<Home />} />
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  </React.StrictMode>
)
