# MedCare HMS – Frontend (React + Vite + Tailwind)

Frontend for the Hospital Management System specification. Runs fully in **demo mode** with sample data until the Django API is connected.

## Run
Windows: double-click `start.bat` (installs packages on first run, then opens http://localhost:5173).

Or manually:
```bash
npm install
cp .env.example .env     # optional
npm run dev              # http://localhost:5173
npm run build            # production build in dist/
```
On the login screen pick any role (Super Admin, Doctor, Nurse, Receptionist, Lab Technician, Pharmacist, Accountant, HR Manager, Patient).

## Environment variables
| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | empty | Django REST base URL, e.g. `http://localhost:8000`. Empty = demo mode. |
| `VITE_DEMO_FALLBACK` | `true` | When the API fails, fall back to demo data. Set `false` to surface errors. |

## Structure
```
src/api/client.js      fetch wrapper, JWT tokens, base URL, demo fallback
src/api/services.js    one method per documented endpoint (spec section 7)
src/data/demo.js       ALL sample data (fictional) – no mocks inside pages
src/store/store.jsx    app state + actions (calls API when configured, then updates UI)
src/routes/nav.js      role-aware menu + route access
src/layouts/           sidebar/topbar layout
src/components/ui.jsx  Card, Table, Modal, Confirm, Badge, Field, Tabs, Toasts, Barcode, print helpers
src/pages/             Dashboard, Patients, Doctors, Appointments, OPD, IPD, Lab, Pharmacy, Billing, HR, Reports/Notifications/Settings, Portal
```

## Important
- Role checks in the frontend only control menus/pages. **Authorization must be enforced by the Django API.**
- No SMS/email is sent, no payment is processed. These appear as "queued (demo)" or "recorded" only.
- All patients, staff and figures are fictional sample data.
- The QR code on the patient card is a visual placeholder.
- API integration has NOT been tested against a live backend. Response shapes may need small mapping changes once the Django serializers are final.
