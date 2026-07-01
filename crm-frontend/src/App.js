// src/App.js
// Routage principal — toutes les pages et leurs protections
import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute   from './components/layout/PrivateRoute';
import AppLayout      from './components/layout/AppLayout';
import { PageLoader } from './components/ui';

// Lazy loading — chaque page chargée à la demande (performance)
const Login        = lazy(() => import('./pages/Login'));
const Dashboard    = lazy(() => import('./pages/Dashboard'));
const Clients      = lazy(() => import('./pages/Clients'));
const ClientDetail = lazy(() => import('./pages/ClientDetail'));
const Kanban       = lazy(() => import('./pages/Kanban'));
const Tasks        = lazy(() => import('./pages/Tasks'));
const Reporting    = lazy(() => import('./pages/Reporting'));
const Users        = lazy(() => import('./pages/Users'));
const PipelineConfig = lazy(() => import('./pages/PipelineConfig'));
const NotFound     = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              fontFamily: 'var(--font-sans)',
              fontSize: '14px',
              borderRadius: '8px',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-md)',
            },
            success: { iconTheme: { primary: 'var(--success)', secondary: '#fff' } },
            error:   { iconTheme: { primary: 'var(--danger)',  secondary: '#fff' } },
          }}
        />

        <Suspense fallback={<PageLoader />}>
          <Routes>

            {/* Route publique */}
            <Route path="/login" element={<Login />} />

            {/* Routes privées — dans le layout */}
            <Route element={
              <PrivateRoute>
                <AppLayout />
              </PrivateRoute>
            }>
              <Route index element={<Navigate to="/dashboard" replace />} />

              <Route path="/dashboard"   element={<Dashboard />} />
              <Route path="/clients"     element={<Clients />} />
              <Route path="/clients/:id" element={<ClientDetail />} />
              <Route path="/kanban"      element={<Kanban />} />
              <Route path="/tasks"       element={<Tasks />} />

              <Route path="/reporting" element={
                <PrivateRoute roles={['ADMIN','MANAGER']}>
                  <Reporting />
                </PrivateRoute>
              } />

              <Route path="/interactions" element={
                <div className="page-body">
                  <h1 className="page-title">Interactions</h1>
                  <p style={{ color:'var(--text-secondary)', marginTop:8 }}>
                    Les interactions sont accessibles depuis chaque fiche client.
                  </p>
                </div>
              } />

              {/* Module 6 — Admin uniquement */}
              <Route path="/users" element={
                <PrivateRoute roles={['ADMIN']}>
                  <Users />
                </PrivateRoute>
              } />

              <Route path="/admin/pipeline" element={
                <PrivateRoute roles={['ADMIN']}>
                  <PipelineConfig />
                </PrivateRoute>
              } />

              <Route path="/logs" element={
                <PrivateRoute roles={['ADMIN']}>
                  <div className="page-body">
                    <h1 className="page-title">Journal des actions</h1>
                    <p style={{ color:'var(--text-secondary)', marginTop:8 }}>
                      Consultez le journal depuis la fiche de chaque utilisateur.
                    </p>
                  </div>
                </PrivateRoute>
              } />
            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
