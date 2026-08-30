import { useQuery } from "@tanstack/react-query";
import {
  CalendarClock,
  ClipboardCheck,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ErrorState, LoadingState } from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { useAuth } from "../auth/AuthProvider";
import { api } from "../../lib/api";
import { formatDate } from "../../lib/format";

export function DashboardPage() {
  const { user, hasPermission } = useAuth();
  const canEmployees = hasPermission("employee.read");
  const canLeave = Boolean(user.employee) && hasPermission("leave.self.read");
  const canApprovals =
    hasPermission("leave.manager.approve") || hasPermission("leave.hr.approve");
  const employees = useQuery({
    queryKey: ["employees", "dashboard"],
    queryFn: () =>
      api
        .get("/employees", { params: { page: 1, limit: 1 } })
        .then((r) => r.data),
    enabled: canEmployees,
  });
  const requests = useQuery({
    queryKey: ["leave-requests", "dashboard"],
    queryFn: () =>
      api
        .get("/leave-requests/me", { params: { page: 1, limit: 5 } })
        .then((r) => r.data),
    enabled: canLeave,
  });
  const approvals = useQuery({
    queryKey: ["leave-approvals", "dashboard"],
    queryFn: () =>
      api
        .get("/leave-approvals", { params: { page: 1, limit: 1 } })
        .then((r) => r.data),
    enabled: canApprovals,
  });
  const loading =
    employees.isLoading || requests.isLoading || approvals.isLoading;
  if (loading) return <LoadingState label="Loading dashboard..." />;
  if (employees.isError || requests.isError || approvals.isError)
    return (
      <ErrorState
        message="Unable to load dashboard"
        retry={() => {
          employees.refetch();
          requests.refetch();
          approvals.refetch();
        }}
      />
    );
  const pendingMine =
    requests.data?.data?.filter((item) => item.status.startsWith("PENDING"))
      .length ?? 0;
  const metrics = [
    {
      label: "Total employees",
      value: canEmployees ? (employees.data?.meta?.total ?? 0) : "—",
      icon: Users,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      label: "My pending leave",
      value: canLeave ? pendingMine : "—",
      icon: CalendarClock,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Pending approvals",
      value: canApprovals ? (approvals.data?.meta?.total ?? 0) : "—",
      icon: ClipboardCheck,
      tone: "bg-violet-50 text-violet-700",
    },
    {
      label: "Permissions",
      value: user.permissions?.length ?? 0,
      icon: ShieldCheck,
      tone: "bg-green-50 text-green-700",
    },
  ];
  return (
    <>
      <PageHeader
        title={`Good day, ${user.displayName}`}
        description="Here is what needs your attention today."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, tone }) => (
          <div className="panel p-5" key={label}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-neutral-500">{label}</p>
                <p className="mt-2 text-3xl font-semibold">{value}</p>
              </div>
              <span className={`rounded-lg p-2.5 ${tone}`}>
                <Icon className="size-5" />
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <section className="panel">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <h2 className="font-semibold">Recent leave requests</h2>
            {canLeave && (
              <Link
                className="text-sm font-medium text-primary-600 hover:text-primary-700"
                to="/leave"
              >
                View all
              </Link>
            )}
          </div>
          {requests.data?.data?.length ? (
            <div className="divide-y">
              {requests.data.data.map((request) => (
                <div
                  key={request.id}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <p className="font-medium">
                      {request.leaveType?.name ?? "Leave"}
                    </p>
                    <p className="mt-1 text-xs text-neutral-500">
                      {formatDate(request.startDate)} –{" "}
                      {formatDate(request.endDate)}
                    </p>
                  </div>
                  <StatusBadge status={request.status} />
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-neutral-500">
              No recent leave requests.
            </div>
          )}
        </section>
        <section className="panel p-5">
          <h2 className="font-semibold">Your access</h2>
          <p className="mt-2 text-sm text-neutral-500">
            Your workspace adapts to assigned permissions.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {user.roles?.map((role) => (
              <span
                key={role}
                className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700"
              >
                {role}
              </span>
            ))}
          </div>
          <p className="mt-6 text-xs text-neutral-400">
            Signed in as {user.email}
          </p>
        </section>
      </div>
    </>
  );
}
