import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ToastContainer } from './components/ToastContainer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { RecommendPage } from './pages/RecommendPage';
import { CreateTripPage } from './pages/CreateTripPage';
import { DashboardPage } from './pages/DashboardPage';
import { TripWorkspacePage } from './pages/TripWorkspacePage';
import { ProfilePage } from './pages/ProfilePage';

export default function App() {
  const routerBase = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '') || '/';
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter basename={routerBase}>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/recommend" element={<RecommendPage />} />
              <Route path="/plan" element={<CreateTripPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/trips/:id"
                element={
                  <ProtectedRoute>
                    <TripWorkspacePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
          <ToastContainer />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
