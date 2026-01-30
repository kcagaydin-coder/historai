import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider, createTheme, MantineColorsTuple, MantineTheme } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';

// Layout ve Rotalar
import { Layout, ProtectedRoute } from './components';

// Sayfa bileşenleri
import Login from './pages/Login';
import MasterAdminLogin from './pages/MasterAdminLogin';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import EmailVerification from './pages/EmailVerification';
import ResendVerification from './pages/ResendVerification';
import PatientList from './pages/Patients/PatientList';
import NewPatient from './pages/Patients/NewPatient';
import AppointmentList from './pages/Appointments/AppointmentList';
import NewAppointment from './pages/Appointments/NewAppointment';
import EditAppointment from './pages/Appointments/EditAppointment';
import QuickAppointmentList from './pages/Appointments/QuickAppointmentList';
import NewQuickAppointment from './pages/Appointments/NewQuickAppointment';
import Profile from './pages/Profile/Profile';
import Settings from './pages/Settings/Settings';
import DevelopmentRoadmap from './pages/DevelopmentRoadmap';
import TreatmentList from './pages/Treatments/TreatmentList';
import NewTreatment from './pages/Treatments/NewTreatment';
import EditTreatment from './pages/Treatments/EditTreatment';
import TreatmentPlan from './pages/Treatments/TreatmentPlan';
import ReportsDashboard from './pages/Reports/ReportsDashboard';
import PatientDetails from './pages/Patients/PatientDetails';
import PatientActivityTimeline from './pages/Patients/PatientActivityTimeline';
import EditPatient from   './pages/Patients/EditPatient';
import ConsultationList from './pages/Consultations/ConsultationList';
import Consultation from './pages/Consultations/Consultation';
import NewConsultation from './pages/Consultations/NewConsultation';
import EditConsultation from './pages/Consultations/EditConsultation';
import NotificationSettings from './pages/Notifications/NotificationSettings';
import InventoryList from './pages/Inventory/InventoryList';
import NewInventoryItem from './pages/Inventory/NewInventoryItem';
import EditInventory from './pages/Inventory/EditInventory';
import FinanceList from './pages/Finance/FinanceList';
import InvoiceList from './pages/Finance/InvoiceList';
import NewTransaction from './pages/Finance/NewTransaction';
import TransactionDetails from './pages/Finance/TransactionDetails';
import SupportList from './pages/Support/SupportList';
import NewSupportTicket from './pages/Support/NewSupportTicket';
import SupportTicketDetails from './pages/Support/SupportTicketDetails';
import TreatmentServicePage from './pages/TreatmentServicePage/TreatmentServicePage'
import PrescriptionList from './pages/Prescriptions/PrescriptionList';
import PrescriptionForm from './pages/Prescriptions/PrescriptionForm';
import LaboratoryPage from './pages/Laboratory/LaboratoryPage';
import ClinicAdminPanel from './pages/Managements/ClinicAdminPanel';
import MasterAdminPanel from './pages/Managements/MasterAdminPanel';
import AnamnesisForm from './pages/Anamnesis/AnamnesisForm';
import AnamnesisSuccess from './pages/Anamnesis/AnamnesisSuccess';

// Modern diş hekimliği teması - Mavi tonlamalar
const dentalBlue: MantineColorsTuple = [
  '#e9f5ff',
  '#d5e9fa',
  '#a8d2f0',
  '#78bbe7',
  '#53a7de',
  '#3a9ad9',
  '#2992d7',
  '#147fc0',
  '#0070af',
  '#00609c'
];

// Tema oluşturma
const theme = createTheme({
  primaryColor: 'dental',
  colors: {
    dental: dentalBlue,
  },
  fontFamily: 'Inter, sans-serif',
  headings: { fontFamily: 'Inter, sans-serif' },
  defaultRadius: 'md',
});

// Ana uygulama bileşeni
function AppContent() {
  const { colorScheme } = useTheme();
  const effectiveColorScheme = colorScheme === 'auto' ? 'light' : colorScheme;
  
  return (
    <MantineProvider 
      theme={theme} 
      defaultColorScheme={effectiveColorScheme}
    >
      <Notifications position="top-right" zIndex={1000} />
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/master-admin-login" element={<MasterAdminLogin />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/verify-email/:token" element={<EmailVerification />} />
            <Route path="/resend-verification" element={<ResendVerification />} />
            
            {/* Ana layout içindeki sayfalar */}
            <Route path="/" element={<Layout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } />
              
              {/* Hastalar */}
              <Route path="/patients" element={
                <ProtectedRoute>
                  <PatientList />
                </ProtectedRoute>
              } />
              <Route path="/patients/new" element={
                <ProtectedRoute>
                  <NewPatient />
                </ProtectedRoute>
              } />
              <Route path="/patients/:id" element={
                <ProtectedRoute>
                  <PatientDetails />
                </ProtectedRoute>
              } />
                <Route path="/patients/:id" element={
                <ProtectedRoute>
                  <PatientActivityTimeline />
                </ProtectedRoute>
              } />
                <Route path="patients/:id/edit" element={
                <ProtectedRoute>
                  <EditPatient/>
                </ProtectedRoute>
              } />
              {/* Randevular */}
              <Route path="/appointments" element={
                <ProtectedRoute>
                  <AppointmentList />
                </ProtectedRoute>
              } />
              <Route path="/appointments/new" element={
                <ProtectedRoute>
                  <NewAppointment />
                </ProtectedRoute>
              } />
              <Route path="/appointments/:id/edit" element={
                <ProtectedRoute>
                  <EditAppointment />
                </ProtectedRoute>
              } />
              {/* Hızlı Randevular  */}
              <Route path="/appointments/quick" element={
                <ProtectedRoute>
                  <QuickAppointmentList />
                </ProtectedRoute>
              } />
              <Route path="/appointments/quick/new" element={
                <ProtectedRoute>
                  <NewQuickAppointment />
                </ProtectedRoute>
              } />
              {/* Profil ve Ayarlar */}
              <Route path="/profile" element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              } />
              <Route path="/settings" element={
                <ProtectedRoute>
                  <Settings />
                </ProtectedRoute>
              } />
              
              {/* Geliştirme Yol Haritası */}
              <Route path="/roadmap" element={
                <ProtectedRoute>
                  <DevelopmentRoadmap />
                </ProtectedRoute>
              } />
              
              {/* Tedaviler */}
              <Route path="/treatments" element={
                <ProtectedRoute>
                  <TreatmentList />
                </ProtectedRoute>
              } />
              <Route path="/treatments/new" element={
                <ProtectedRoute>
                  <NewTreatment />
                </ProtectedRoute>
              } />
              <Route path="/treatments/:id/edit" element={
                <ProtectedRoute>
                  <EditTreatment />
                </ProtectedRoute>
              } />
                <Route 
                path="/treatment-types" 
                element={
                  <ProtectedRoute>
                    <TreatmentServicePage />
                  </ProtectedRoute>
                } 
              />
              <Route path="/treatmentPlan" element={
                <ProtectedRoute>
                  <TreatmentPlan />
                </ProtectedRoute>
              } />
              {/* Raporlar */}
              <Route path="/reports" element={
                <ProtectedRoute>
                  <ReportsDashboard />
                </ProtectedRoute>
              } />
              
              {/* Konsültasyonlar */}
              <Route path="/consultation-requests" element={
                <ProtectedRoute>
                  <Consultation />
                </ProtectedRoute>
              } />
              <Route path="/consultations" element={
                <ProtectedRoute>
                  <ConsultationList />
                </ProtectedRoute>
              } />
              <Route path="/consultations/new" element={
                <ProtectedRoute>
                  <NewConsultation />
                </ProtectedRoute>
              } />
              <Route path="/consultations/:id/edit" element={
                <ProtectedRoute>
                  <EditConsultation />
                </ProtectedRoute>
              } />
              {/* Bildirim Ayarları */}
              <Route path="/notifications" element={
                <ProtectedRoute>
                  <NotificationSettings />
                </ProtectedRoute>
              } />

              {/* SMS ve Email Bildirimleri */}
              <Route 
                path="/notifications" 
                element={
                  <ProtectedRoute>
                    <NotificationSettings />
                  </ProtectedRoute>
                } 
              />

              {/* Stok Yönetimi */}
              <Route 
                path="/inventory" 
                element={
                  <ProtectedRoute>
                    <InventoryList />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/inventory/new" 
                element={
                  <ProtectedRoute>
                    <NewInventoryItem />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/inventory/:id/edit" 
                element={
                  <ProtectedRoute>
                    <EditInventory />
                  </ProtectedRoute>
                } 
              />

              {/* Finans */}
              <Route 
                path="/finance" 
                element={
                  <ProtectedRoute>
                    <FinanceList />
                  </ProtectedRoute>
                } 
              />
              {/* Invoices */}
               <Route 
                path="/invoices" 
                element={
                  <ProtectedRoute>
                    <InvoiceList/>
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/finance/new" 
                element={
                  <ProtectedRoute>
                    <NewTransaction />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/finance/:id" 
                element={
                  <ProtectedRoute>
                    <TransactionDetails />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/finance/edit/:id" 
                element={
                  <ProtectedRoute>
                    <NewTransaction />
                  </ProtectedRoute>
                } 
              />            
              {/* Destek */}
              <Route 
                path="/support" 
                element={
                  <ProtectedRoute>
                    <SupportList />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/support/new" 
                element={
                  <ProtectedRoute>
                    <NewSupportTicket />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/support/:id" 
                element={
                  <ProtectedRoute>
                    <SupportTicketDetails />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/support/edit/:id" 
                element={
                  <ProtectedRoute>
                    <NewSupportTicket />
                  </ProtectedRoute>
                } 
              />
              { /* Reçeteler */}
            <Route 
              path="/prescriptions" 
              element={
                <ProtectedRoute>
                  <PrescriptionList /> 
                </ProtectedRoute>
              }
            />
            <Route 
              path="/prescriptions/create" 
              element={
                <ProtectedRoute>
                  <PrescriptionForm /> 
                </ProtectedRoute>
              }
            />
            <Route 
              path="/prescriptions/edit/:id" 
              element={
                <ProtectedRoute>
                  <PrescriptionForm /> 
                </ProtectedRoute>
              }
            />
            {/* Laboratuvar */}
              <Route 
                path="/laboratory" 
                element={
                  <ProtectedRoute>
                    <LaboratoryPage /> 
                  </ProtectedRoute>
                }
              />
            </Route>
             {/* clinic admin panel */}
              <Route 
                path="/clinic-admin" 
                element={
                  <ProtectedRoute>
                    <ClinicAdminPanel /> 
                  </ProtectedRoute>
                }
              />
              {/* master admin panel */}
              <Route 
                path="/master-admin" 
                element={
                  <ProtectedRoute>
                    <MasterAdminPanel /> 
                  </ProtectedRoute>
                }
              />
              <Route 
                path="/anamnesis-form/:patient_id" 
                element={<AnamnesisForm />} 
              />
              {/* Anamnez başarı sayfası */}
              <Route 
                path="/success" 
                element={<AnamnesisSuccess />} 
              />
            {/* 404 sayfası */}
            <Route path="*" element={<div>404 - Sayfa Bulunamadı</div>} />
          </Routes>
        </Router>
      </AuthProvider>
    </MantineProvider>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

export default App;
