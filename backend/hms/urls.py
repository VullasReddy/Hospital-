from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from hms import views

urlpatterns = [
    path('health/', views.health),
    path('auth/login/', views.login_view),
    path('auth/refresh/', TokenRefreshView.as_view()),
    path('bootstrap/', views.bootstrap_view),
    path('dashboard/summary/', views.dashboard_summary),

    path('patients/', views.PatientListCreateView.as_view()),
    path('patients/<str:pk>/', views.PatientDetailView.as_view()),
    path('patients/<str:pk>/ehr/', views.patient_ehr),
    path('patients/<str:pk>/documents/', views.PatientDocumentCreateView.as_view()),

    path('doctors/', views.DoctorListCreateView.as_view()),
    path('doctors/<str:pk>/availability/', views.doctor_availability),
    path('doctors/<str:pk>/leaves/', views.DoctorLeaveCreateView.as_view()),

    path('appointments/', views.AppointmentListCreateView.as_view()),
    path('appointments/<str:pk>/reschedule/', views.AppointmentRescheduleView.as_view()),
    path('appointments/<str:pk>/cancel/', views.AppointmentCancelView.as_view()),
    path('appointments/<str:pk>/status/', views.AppointmentStatusView.as_view()),
    path('queue/<str:doctor_id>/', views.doctor_queue),

    path('opd/visits/', views.OpdVisitCreateView.as_view()),
    path('opd/visits/<str:visit_id>/prescription/', views.OpdPrescriptionCreateView.as_view()),
    path('opd/consultations/', views.OpdConsultationSaveView.as_view()),

    path('ipd/admissions/', views.IpdAdmissionCreateView.as_view()),
    path('ipd/beds/', views.ipd_beds),
    path('ipd/beds/<str:pk>/status/', views.IpdBedStatusView.as_view()),
    path('ipd/admissions/<str:pk>/transfer/', views.IpdTransferView.as_view()),
    path('ipd/admissions/<str:pk>/notes/', views.IpdNoteCreateView.as_view()),
    path('ipd/admissions/<str:pk>/discharge/', views.IpdDischargeView.as_view()),

    path('lab/orders/', views.LabOrderCreateView.as_view()),
    path('lab/orders/<str:pk>/', views.LabOrderUpdateView.as_view()),
    path('lab/results/<str:pk>/approve/', views.LabApproveView.as_view()),

    path('pharmacy/medicines/', views.MedicineListCreateView.as_view()),
    path('pharmacy/sales/', views.PharmacySaleCreateView.as_view()),
    path('pharmacy/purchase-orders/', views.PurchaseOrderCreateView.as_view()),
    path('pharmacy/purchase-orders/<str:pk>/receive/', views.PurchaseOrderReceiveView.as_view()),
    path('pharmacy/stock-adjustments/', views.StockAdjustmentCreateView.as_view()),

    path('billing/invoices/', views.InvoiceCreateView.as_view()),
    path('billing/payments/', views.PaymentCreateView.as_view()),
    path('billing/adjustments/', views.BillingAdjustmentCreateView.as_view()),
    path('billing/adjustments/<str:pk>/decide/', views.BillingAdjustmentDecideView.as_view()),
    path('billing/invoices/<str:pk>/claim/', views.ClaimStatusUpdateView.as_view()),
    path('billing/services/', views.ServiceItemCreateView.as_view()),

    path('hr/employees/', views.HrEmployeeListView.as_view()),
    path('hr/leaves/', views.HrLeaveCreateView.as_view()),
    path('hr/leaves/<str:pk>/decide/', views.HrLeaveDecideView.as_view()),
    path('hr/attendance/', views.HrAttendanceView.as_view()),

    path('notifications/mark-all-read/', views.notifications_mark_all_read),
    path('settings/profile/', views.HospitalProfileUpdateView.as_view()),
]
