import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout/Layout';
import FormPage from './pages/FormPage';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
// import AdminSpecialties from './pages/AdminSpecialties';
// import AdminDependencies from './pages/AdminDependencies';
import AdminUsers from './pages/AdminUsers';
// import AdminTroopTypes from './pages/AdminTroopTypes';
import StatusPage from './pages/StatusPage';
import CompletedOncePage from './pages/CompletedOncePage';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';
import AdminAllocationResults from './pages/AdminAllocationResults';
import AdminRegister from './pages/AdminRegister'; // DÜZƏLİŞ: Bu sətir əlavə edildi
import AdminUnifiedSpecialties from './pages/AdminUnifiedSpecialties'; // <<< YENİ
import AdminManagement from './pages/AdminManagement';
import ServerConfig from './components/ServerConfig/ServerConfig'; // YENİ: Server konfig

function App() {
  return (
    <AuthProvider>
      <Router basename='/secim'>
        <div className="min-h-screen bg-mmu-light">
          <Routes>
            {/* Əsas səhifəni FormPage olaraq təyin edir */}
            <Route path="/" element={<FormPage />} />
            <Route path="/form" element={<FormPage />} />
            <Route path="/status" element={<StatusPage />} />
            <Route path="/completed" element={<CompletedOncePage />} />
            
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/register" element={<AdminRegister />} />

            {/* Server Konfigurasiya səhifəsi - Layout daxilində */}
            <Route
              path="/server-config"
              element={
                <ProtectedRoute>
                  <Layout>
                    <ServerConfig />
                  </Layout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <Layout>
                    <AdminDashboard />
                  </Layout>
                </ProtectedRoute>
              }
            />
            {/* <Route
              path="/admin/specialties"
              element={
                <ProtectedRoute>
                  <Layout>
                    <AdminSpecialties />
                  </Layout>
                </ProtectedRoute>
              }
            /> */}
            <Route
              path="/admin/allocation-results"
              element={
                <ProtectedRoute>
                  <Layout>
                    <AdminAllocationResults />
                  </Layout>
                </ProtectedRoute>
              }
            />
           <Route
              path="/admin/dependencies" // Köhnə yollardan birini əsas götürürük
              element={
                <ProtectedRoute>
                  <Layout>
                    <AdminUnifiedSpecialties /> {/* <<< DƏYİŞDİRİLDİ */}
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute>
                  <Layout>
                    <AdminUsers />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/management"
              element={
                <ProtectedRoute>
                  <Layout>
                    <AdminManagement />
                  </Layout>
                </ProtectedRoute>
              }
            />
            {/* <Route
              path="/admin/troop-types"
              element={
                <ProtectedRoute>
                  <Layout>
                    <AdminTroopTypes />
                  </Layout>
                </ProtectedRoute>
              }
            /> */}
            {/* İstifadəçi mövcud olmayan bir səhifəyə daxil olduqda ana səhifəyə yönləndirir */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                iconTheme: {
                  primary: '#F7CF44',
                  secondary: '#252F3E',
                },
              },
              error: {
                duration: 5000,
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;