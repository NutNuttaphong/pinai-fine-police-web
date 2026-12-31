import { lazy, ReactNode, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { ToastProvider } from './shared/components/ToastContext';
import { AppLayout } from './app/AppLayout';

const LoginPage = lazy(() =>
  import('./features/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const DashboardPage = lazy(() =>
  import('./features/dashboard/DashboardPage').then((m) => ({
    default: m.DashboardPage,
  })),
);
const CasesListPage = lazy(() =>
  import('./features/cases/CasesListPage').then((m) => ({
    default: m.CasesListPage,
  })),
);
const CreateCasePage = lazy(() =>
  import('./features/cases/CreateCasePage').then((m) => ({
    default: m.CreateCasePage,
  })),
);
const CaseDetailPage = lazy(() =>
  import('./features/cases/CaseDetailPage').then((m) => ({
    default: m.CaseDetailPage,
  })),
);
const ProsecutionQueuePage = lazy(() =>
  import('./features/prosecution/ProsecutionQueuePage').then((m) => ({
    default: m.ProsecutionQueuePage,
  })),
);
const UsersPage = lazy(() =>
  import('./features/settings/UsersPage').then((m) => ({
    default: m.UsersPage,
  })),
);
const ReportsPage = lazy(() =>
  import('./features/reports/ReportsPage').then((m) => ({
    default: m.ReportsPage,
  })),
);
const AuditLogsPage = lazy(() =>
  import('./features/settings/AuditLogsPage').then((m) => ({
    default: m.AuditLogsPage,
  })),
);
const MasterDataPage = lazy(() =>
  import('./features/settings/MasterDataPage').then((m) => ({
    default: m.MasterDataPage,
  })),
);
const CitizenPortalPage = lazy(() =>
  import('./features/citizen/CitizenPortalPage').then((m) => ({
    default: m.CitizenPortalPage,
  })),
);
const VerifyDocumentPage = lazy(() =>
  import('./features/citizen/VerifyDocumentPage').then((m) => ({
    default: m.VerifyDocumentPage,
  })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
    },
  },
});

function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500">
      กำลังโหลดหน้าจอ...
    </div>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/citizen" element={<CitizenPortalPage />} />
                <Route path="/verify" element={<VerifyDocumentPage />} />
                <Route path="/verify/:code" element={<VerifyDocumentPage />} />
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardPage />} />
                  <Route path="cases" element={<CasesListPage />} />
                  <Route path="cases/new" element={<CreateCasePage />} />
                  <Route path="cases/:id" element={<CaseDetailPage />} />
                  <Route path="prosecution" element={<ProsecutionQueuePage />} />
                  <Route path="reports" element={<ReportsPage />} />
                  <Route path="settings/users" element={<UsersPage />} />
                  <Route path="settings/master-data" element={<MasterDataPage />} />
                  <Route path="settings/audit-logs" element={<AuditLogsPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
