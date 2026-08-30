import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock3, LogIn, LogOut } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { useToast } from "../../app/ToastProvider";
import { api, apiMessage } from "../../lib/api";
import { formatDate, formatDateTime } from "../../lib/format";
import { useAuth } from "../auth/AuthProvider";

export function AttendancePage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const scope = hasPermission("attendance.all.read")
    ? "all"
    : hasPermission("attendance.team.read")
      ? "team"
      : "me";
  const endpoint = scope === "all" ? "/attendance" : `/attendance/${scope}`;
  const query = useQuery({
    queryKey: ["attendance", scope, page],
    queryFn: () =>
      api.get(endpoint, { params: { page, limit: 10 } }).then((r) => r.data),
  });
  const action = useMutation({
    mutationFn: (type) =>
      api.post(`/attendance/${type}`, type === "clock-in" ? {} : undefined),
    onSuccess: (_, type) => {
      toast.success(
        type === "clock-in" ? "Clock-in successful." : "Clock-out successful.",
      );
      client.invalidateQueries({ queryKey: ["attendance"] });
    },
    onError: (error) =>
      toast.error(apiMessage(error, "Attendance action failed")),
  });
  return (
    <>
      <PageHeader
        title="Attendance"
        description={
          scope === "all"
            ? "Review attendance across the company."
            : scope === "team"
              ? "Review attendance for your direct reports."
              : "View and record your daily attendance."
        }
        action={
          hasPermission("attendance.clock") && (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                loading={action.isPending && action.variables === "clock-in"}
                onClick={() => action.mutate("clock-in")}
              >
                <LogIn className="size-4" />
                Clock in
              </Button>
              <Button
                loading={action.isPending && action.variables === "clock-out"}
                onClick={() => action.mutate("clock-out")}
              >
                <LogOut className="size-4" />
                Clock out
              </Button>
            </div>
          )
        }
      />
      <div className="panel overflow-hidden">
        {query.isLoading ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState
            message="Unable to load attendance"
            retry={query.refetch}
          />
        ) : !query.data.data.length ? (
          <EmptyState
            title="No attendance records yet"
            description="Attendance records will appear after clock-in."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                <tr>
                  {scope !== "me" && <th className="px-4 py-3">Employee</th>}
                  <th className="px-4 py-3">Work date</th>
                  <th className="px-4 py-3">Clock in</th>
                  <th className="px-4 py-3">Clock out</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {query.data.data.map((record) => (
                  <tr key={record.id} className="hover:bg-neutral-50">
                    {scope !== "me" && (
                      <td className="px-4 py-3 font-medium">
                        {record.employee?.fullName ??
                          `Employee #${record.employeeId}`}
                      </td>
                    )}
                    <td className="px-4 py-3">{formatDate(record.workDate)}</td>
                    <td className="px-4 py-3 text-neutral-600">
                      {formatDateTime(record.clockInAt)}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {formatDateTime(record.clockOutAt)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={record.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={query.data?.meta} onPage={setPage} />
      </div>
      <div className="mt-4 flex items-center gap-2 text-xs text-neutral-500">
        <Clock3 className="size-4" />
        Attendance timestamps are recorded using server time.
      </div>
    </>
  );
}
