import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { AdminPage } from "../features/admin/AdminPage";
import { AttendancePage } from "../features/attendance/AttendancePage";
import { AuthProvider } from "../features/auth/AuthProvider";
import { LoginPage } from "../features/auth/LoginPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { EmployeesPage } from "../features/employees/EmployeesPage";
import { LeavePage } from "../features/leave/LeavePage";
import { NotificationsPage } from "../features/notifications/NotificationsPage";
import { OrganizationPage } from "../features/organization/OrganizationPage";
import { ProtectedRoute } from "./ProtectedRoute";
import { ToastProvider } from "./ToastProvider";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false },
  },
});
const protect = (element, options = {}) => (
  <ProtectedRoute {...options}>{element}</ProtectedRoute>
);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={protect(<AppShell />)}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route
                  path="/employees"
                  element={protect(<EmployeesPage />, {
                    permission: "employee.read",
                  })}
                />
                <Route
                  path="/organization"
                  element={protect(<OrganizationPage />, {
                    anyPermission: ["department.read", "position.read"],
                  })}
                />
                <Route
                  path="/attendance"
                  element={protect(<AttendancePage />, {
                    anyPermission: [
                      "attendance.self.read",
                      "attendance.team.read",
                      "attendance.all.read",
                    ],
                  })}
                />
                <Route
                  path="/leave"
                  element={protect(<LeavePage />, {
                    anyPermission: [
                      "leave.self.read",
                      "leave.team.read",
                      "leave.all.read",
                    ],
                  })}
                />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route
                  path="/admin"
                  element={protect(<AdminPage />, {
                    permission: "role.manage",
                  })}
                />
                <Route
                  path="/forbidden"
                  element={
                    <MessagePage
                      title="Access denied"
                      description="You do not have permission to view this page."
                    />
                  }
                />
              </Route>
              <Route
                path="*"
                element={
                  <MessagePage
                    title="Page not found"
                    description="The page you requested does not exist."
                  />
                }
              />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

function MessagePage({ title, description }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 p-6 text-center">
      <div>
        <p className="text-6xl font-semibold text-primary-100">HRIS</p>
        <h1 className="mt-5 text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-neutral-500">{description}</p>
        <a
          href="/dashboard"
          className="mt-6 inline-block font-medium text-primary-600"
        >
          Return to dashboard
        </a>
      </div>
    </main>
  );
}
