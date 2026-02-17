import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { AttendanceProvider } from "@/hooks/AttendanceContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import AppLayout from "./components/AppLayout";

const Auth = lazy(() => import("./pages/Auth"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Projects = lazy(() => import("./pages/Projects"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const MyTasks = lazy(() => import("./pages/MyTasks"));
const TaskDetail = lazy(() => import("./pages/TaskDetail"));
const TimeLogs = lazy(() => import("./pages/TimeLogs"));
const Attendance = lazy(() => import("./pages/Attendance"));
const AttendanceSettings = lazy(() => import("./pages/AttendanceSettings"));
const Reports = lazy(() => import("./pages/Reports"));
const Team = lazy(() => import("./pages/Team"));
const Teams = lazy(() => import("./pages/Teams"));
const RoleManagement = lazy(() => import("./pages/RoleManagement"));
const Approvals = lazy(() => import("./pages/Approvals"));
const AuditLogs = lazy(() => import("./pages/AuditLogs"));
const PortfolioGantt = lazy(() => import("./pages/PortfolioGantt"));
const Portfolios = lazy(() => import("./pages/Portfolios"));
const PortfolioDetail = lazy(() => import("./pages/PortfolioDetail"));
const ResourceCapacity = lazy(() => import("./pages/ResourceCapacity"));
const OrganizationSettings = lazy(() => import("./pages/OrganizationSettings"));
const UserDirectory = lazy(() => import("./pages/UserDirectory"));
const ClientPortal = lazy(() => import("./pages/ClientPortal"));
const Invoices = lazy(() => import("./pages/Invoices"));
const Clients = lazy(() => import("./pages/Clients"));
const MyProfile = lazy(() => import("./pages/MyProfile"));
const OvertimeManagement = lazy(() => import("./pages/OvertimeManagement"));
const OnDutyRequests = lazy(() => import("./pages/OnDutyRequests"));
const RegularizationRequests = lazy(() => import("./pages/RegularizationRequests"));
const PayrollSettings = lazy(() => import("./pages/PayrollSettings"));
const AttendanceReports = lazy(() => import("./pages/AttendanceReports"));
const LeaveManagement = lazy(() => import("./pages/LeaveManagement"));
const LeaveSettings = lazy(() => import("./pages/LeaveSettings"));
const HolidayCalendar = lazy(() => import("./pages/HolidayCalendar"));
const WorkCalendarSettings = lazy(() => import("./pages/WorkCalendarSettings"));
const ShiftSettings = lazy(() => import("./pages/ShiftSettings"));
const MyShifts = lazy(() => import("./pages/MyShifts"));
const SeedData = lazy(() => import("./pages/SeedData"));
const FeaturesCMS = lazy(() => import("./pages/FeaturesCMS"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AttendanceProvider>
            <Suspense fallback={<div className="flex h-screen items-center justify-center"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" /></div>}>
              <Routes>
                <Route path="/auth" element={<Auth />} />
                <Route element={<ProtectedRoute />}>
                  <Route element={<AppLayout />}>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/projects" element={<Projects />} />
                    <Route path="/projects/:projectId" element={<ProjectDetail />} />
                    <Route path="/projects/:projectId/tasks/:taskId" element={<TaskDetail />} />
                    <Route path="/tasks" element={<MyTasks />} />
                    <Route path="/time-logs" element={<TimeLogs />} />
                    <Route path="/attendance" element={<Attendance />} />
                    <Route path="/attendance/settings" element={<AttendanceSettings />} />
                    <Route path="/attendance/overtime" element={<OvertimeManagement />} />
                    <Route path="/attendance/on-duty" element={<OnDutyRequests />} />
                    <Route path="/attendance/regularization" element={<RegularizationRequests />} />
                    <Route path="/attendance/payroll" element={<PayrollSettings />} />
                    <Route path="/attendance/reports" element={<AttendanceReports />} />
                    <Route path="/approvals" element={<Approvals />} />
                    <Route path="/portfolio" element={<PortfolioGantt />} />
                    <Route path="/portfolios" element={<Portfolios />} />
                    <Route path="/portfolios/:portfolioId" element={<PortfolioDetail />} />
                    <Route path="/resource-capacity" element={<ResourceCapacity />} />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/team" element={<Team />} />
                    <Route path="/teams" element={<Teams />} />
                    <Route path="/roles" element={<RoleManagement />} />
                    <Route path="/audit-logs" element={<AuditLogs />} />
                    <Route path="/organization" element={<OrganizationSettings />} />
                    <Route path="/user-directory" element={<UserDirectory />} />
                    <Route path="/client-portal" element={<ClientPortal />} />
                    <Route path="/invoices" element={<Invoices />} />
                    <Route path="/clients" element={<Clients />} />
                    <Route path="/my-profile" element={<MyProfile />} />
                    <Route path="/leave" element={<LeaveManagement />} />
                    <Route path="/leave/settings" element={<LeaveSettings />} />
                    <Route path="/holidays" element={<HolidayCalendar />} />
                    <Route path="/work-calendar" element={<WorkCalendarSettings />} />
                    <Route path="/shifts" element={<ShiftSettings />} />
                    <Route path="/my-shifts" element={<MyShifts />} />
                    <Route path="/seed-data" element={<SeedData />} />
                    <Route path="/features" element={<FeaturesCMS />} />
                  </Route>
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </AttendanceProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
