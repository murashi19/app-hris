import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Check, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "../../components/ui/Button";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/ui/Feedback";
import { Modal } from "../../components/ui/Modal";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { useToast } from "../../app/ToastProvider";
import { api, apiMessage } from "../../lib/api";
import { cx, formatDate } from "../../lib/format";
import { useAuth } from "../auth/AuthProvider";

const requestSchema = z
  .object({
    leaveTypeId: z.string().min(1, "Select a leave type"),
    startDate: z.string().min(1),
    endDate: z.string().min(1),
    reason: z.string().trim().min(3, "Explain the reason"),
  })
  .refine(
    (value) =>
      !value.startDate || !value.endDate || value.endDate >= value.startDate,
    { message: "End date cannot be earlier", path: ["endDate"] },
  );

const balanceSchema = z.object({
  employeeId: z.string().min(1, "Select an employee"),
  leaveTypeId: z.string().min(1, "Select a leave type"),
  year: z
    .string()
    .regex(/^\d{4}$/, "Enter a valid year")
    .refine((value) => Number(value) >= 2000 && Number(value) <= 2200, {
      message: "Year must be between 2000 and 2200",
    }),
  amount: z
    .string()
    .min(1, "Enter an amount")
    .refine((value) => Number.isFinite(Number(value)), {
      message: "Enter a valid amount",
    }),
  reason: z.string(),
});

export function LeavePage() {
  const { user, hasPermission } = useAuth();
  const canSelf = Boolean(user.employee) && hasPermission("leave.self.read");
  const canApprove =
    hasPermission("leave.manager.approve") || hasPermission("leave.hr.approve");
  const canManageBalances = hasPermission("leave.balance.manage");
  const [tab, setTab] = useState(canSelf ? "mine" : "approvals");
  const [page, setPage] = useState(1);
  const [requestOpen, setRequestOpen] = useState(false);
  const [balanceOpen, setBalanceOpen] = useState(false);
  const [balanceMode, setBalanceMode] = useState("entitlement");
  const [rejecting, setRejecting] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const toast = useToast();
  const client = useQueryClient();
  const types = useQuery({
    queryKey: ["leave-types"],
    queryFn: () => api.get("/leave-types").then((r) => r.data.data),
  });
  const employees = useQuery({
    queryKey: ["employees", "balance-options"],
    queryFn: () =>
      api
        .get("/employees", { params: { page: 1, limit: 100, status: "ACTIVE" } })
        .then((r) => r.data.data),
    enabled: canManageBalances && balanceOpen,
  });
  const balances = useQuery({
    queryKey: ["leave-balances", "me"],
    queryFn: () => api.get("/leave-balances/me").then((r) => r.data.data),
    enabled: canSelf,
  });
  const mine = useQuery({
    queryKey: ["leave-requests", "me", page],
    queryFn: () =>
      api
        .get("/leave-requests/me", { params: { page, limit: 10 } })
        .then((r) => r.data),
    enabled: canSelf && tab === "mine",
  });
  const approvals = useQuery({
    queryKey: ["leave-approvals", page],
    queryFn: () =>
      api
        .get("/leave-approvals", { params: { page, limit: 10 } })
        .then((r) => r.data),
    enabled: canApprove && tab === "approvals",
  });
  const form = useForm({
    resolver: zodResolver(requestSchema),
    defaultValues: { leaveTypeId: "", startDate: "", endDate: "", reason: "" },
  });
  const balanceForm = useForm({
    resolver: zodResolver(balanceSchema),
    defaultValues: {
      employeeId: "",
      leaveTypeId: "",
      year: String(new Date().getFullYear()),
      amount: "",
      reason: "",
    },
  });
  const submit = useMutation({
    mutationFn: (values) =>
      api.post("/leave-requests", {
        ...values,
        leaveTypeId: Number(values.leaveTypeId),
      }),
    onSuccess: () => {
      toast.success("Leave request submitted.");
      client.invalidateQueries({ queryKey: ["leave-requests"] });
      setRequestOpen(false);
      form.reset();
    },
    onError: (error) =>
      toast.error(apiMessage(error, "Unable to submit leave request")),
  });
  const transition = useMutation({
    mutationFn: ({ id, action, reason }) =>
      api.post(
        `/leave-requests/${id}/${action}`,
        reason ? { reason } : undefined,
      ),
    onSuccess: (_, variables) => {
      toast.success(
        variables.action === "reject"
          ? "Leave request rejected."
          : "Leave request approved.",
      );
      client.invalidateQueries({ queryKey: ["leave-approvals"] });
      setRejecting(null);
      setRejectReason("");
    },
    onError: (error) =>
      toast.error(apiMessage(error, "Unable to process leave request")),
  });
  const cancel = useMutation({
    mutationFn: (id) => api.post(`/leave-requests/${id}/cancel`),
    onSuccess: () => {
      toast.success("Leave request cancelled.");
      client.invalidateQueries({ queryKey: ["leave-requests"] });
    },
    onError: (error) =>
      toast.error(apiMessage(error, "Unable to cancel request")),
  });
  const manageBalance = useMutation({
    mutationFn: (values) => {
      const payload = {
        employeeId: Number(values.employeeId),
        leaveTypeId: Number(values.leaveTypeId),
        year: Number(values.year),
      };
      if (balanceMode === "entitlement") {
        return api.put("/leave-balances/entitlement", {
          ...payload,
          entitled: Number(values.amount),
        });
      }
      return api.post("/leave-balances/adjust", {
        ...payload,
        amount: Number(values.amount),
        reason: values.reason.trim(),
      });
    },
    onSuccess: () => {
      toast.success(
        balanceMode === "entitlement"
          ? "Leave entitlement saved."
          : "Leave balance adjusted.",
      );
      client.invalidateQueries({ queryKey: ["leave-balances"] });
      setBalanceOpen(false);
      balanceForm.reset({
        employeeId: "",
        leaveTypeId: "",
        year: String(new Date().getFullYear()),
        amount: "",
        reason: "",
      });
    },
    onError: (error) =>
      toast.error(apiMessage(error, "Unable to update leave balance")),
  });
  const submitBalance = (values) => {
    const amount = Number(values.amount);
    balanceForm.clearErrors(["amount", "reason"]);
    if (balanceMode === "entitlement" && amount < 0) {
      balanceForm.setError("amount", {
        message: "Entitlement cannot be negative",
      });
      return;
    }
    if (balanceMode === "adjustment" && amount === 0) {
      balanceForm.setError("amount", {
        message: "Adjustment cannot be zero",
      });
      return;
    }
    if (balanceMode === "adjustment" && values.reason.trim().length < 3) {
      balanceForm.setError("reason", {
        message: "Explain the adjustment reason",
      });
      return;
    }
    manageBalance.mutate(values);
  };
  const dataQuery = tab === "mine" ? mine : approvals;
  const data = dataQuery.data?.data ?? [];
  return (
    <>
      <PageHeader
        title="Leave"
        description="Review balances, submit leave, and process approval tasks."
        action={
          (canManageBalances ||
            (canSelf && hasPermission("leave.create"))) && (
            <div className="flex flex-wrap gap-2">
              {canManageBalances && (
                <Button
                  variant="secondary"
                  onClick={() => setBalanceOpen(true)}
                >
                  <SlidersHorizontal className="size-4" />
                  Manage balances
                </Button>
              )}
              {canSelf && hasPermission("leave.create") && (
                <Button onClick={() => setRequestOpen(true)}>
                  <CalendarPlus className="size-4" />
                  Request leave
                </Button>
              )}
            </div>
          )
        }
      />
      {canSelf && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {balances.isLoading ? (
            <div className="panel col-span-full">
              <LoadingState />
            </div>
          ) : balances.data?.length ? (
            balances.data.map((balance) => (
              <div className="panel p-5" key={balance.id}>
                <p className="text-sm text-neutral-500">
                  {balance.leaveType?.name}
                </p>
                <p className="mt-2 text-3xl font-semibold">
                  {balance.available}
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  {balance.used} used of {balance.entitled + balance.adjustment}
                </p>
              </div>
            ))
          ) : (
            <div className="panel col-span-full p-5 text-sm text-neutral-500">
              No leave balances have been assigned for this year.
            </div>
          )}
        </div>
      )}
      <div className="panel overflow-hidden">
        <div className="flex gap-1 border-b p-2">
          {canSelf && (
            <Tab
              active={tab === "mine"}
              onClick={() => {
                setTab("mine");
                setPage(1);
              }}
            >
              My requests
            </Tab>
          )}
          {canApprove && (
            <Tab
              active={tab === "approvals"}
              onClick={() => {
                setTab("approvals");
                setPage(1);
              }}
            >
              Approval queue
            </Tab>
          )}
        </div>
        {dataQuery.isLoading ? (
          <LoadingState />
        ) : dataQuery.isError ? (
          <ErrorState
            message="Unable to load leave data"
            retry={dataQuery.refetch}
          />
        ) : !data.length ? (
          <EmptyState
            title={
              tab === "mine" ? "No leave requests yet" : "No pending approvals"
            }
            description={
              tab === "mine"
                ? "Your submitted requests will appear here."
                : "Approval tasks assigned to you will appear here."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                <tr>
                  {tab === "approvals" && (
                    <th className="px-4 py-3">Employee</th>
                  )}
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.map((request) => (
                  <tr key={request.id}>
                    {tab === "approvals" && (
                      <td className="px-4 py-3 font-medium">
                        {request.employee?.fullName}
                      </td>
                    )}
                    <td className="px-4 py-3">{request.leaveType?.name}</td>
                    <td className="px-4 py-3 text-neutral-600">
                      {formatDate(request.startDate)} –{" "}
                      {formatDate(request.endDate)}
                    </td>
                    <td className="px-4 py-3">{request.duration} day(s)</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={request.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {tab === "mine" &&
                          request.status.startsWith("PENDING") && (
                            <Button
                              variant="secondary"
                              loading={
                                cancel.isPending &&
                                cancel.variables === request.id
                              }
                              onClick={() => cancel.mutate(request.id)}
                            >
                              Cancel
                            </Button>
                          )}
                        {tab === "approvals" && (
                          <>
                            <Button
                              variant="secondary"
                              onClick={() => setRejecting(request)}
                            >
                              <X className="size-4" />
                              Reject
                            </Button>
                            <Button
                              loading={
                                transition.isPending &&
                                transition.variables?.id === request.id
                              }
                              onClick={() =>
                                transition.mutate({
                                  id: request.id,
                                  action:
                                    request.status === "PENDING_MANAGER"
                                      ? "manager-approve"
                                      : "hr-approve",
                                })
                              }
                            >
                              <Check className="size-4" />
                              Approve
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={dataQuery.data?.meta} onPage={setPage} />
      </div>
      <Modal
        open={balanceOpen}
        onClose={() => setBalanceOpen(false)}
        title="Manage leave balance"
        description="Set annual entitlement or record a traceable balance adjustment."
      >
        <div className="mb-4 flex gap-1 rounded-lg bg-neutral-50 p-1">
          <Tab
            active={balanceMode === "entitlement"}
            onClick={() => {
              setBalanceMode("entitlement");
              balanceForm.clearErrors();
            }}
          >
            Set entitlement
          </Tab>
          <Tab
            active={balanceMode === "adjustment"}
            onClick={() => {
              setBalanceMode("adjustment");
              balanceForm.clearErrors();
            }}
          >
            Adjust balance
          </Tab>
        </div>
        <form
          className="space-y-4"
          onSubmit={balanceForm.handleSubmit(submitBalance)}
        >
          <label>
            <span className="field-label">Employee *</span>
            <select
              className="field-input"
              {...balanceForm.register("employeeId")}
            >
              <option value="">Select employee</option>
              {employees.data?.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.fullName} ({employee.employeeNumber})
                </option>
              ))}
            </select>
            <FormError value={balanceForm.formState.errors.employeeId} />
            {employees.isError && (
              <span className="mt-1 block text-xs text-red-600">
                Employees could not be loaded.
              </span>
            )}
          </label>
          <label>
            <span className="field-label">Leave type *</span>
            <select
              className="field-input"
              {...balanceForm.register("leaveTypeId")}
            >
              <option value="">Select type</option>
              {types.data?.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
            <FormError value={balanceForm.formState.errors.leaveTypeId} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="field-label">Year *</span>
              <input
                type="number"
                min="2000"
                max="2200"
                className="field-input"
                {...balanceForm.register("year")}
              />
              <FormError value={balanceForm.formState.errors.year} />
            </label>
            <label>
              <span className="field-label">
                {balanceMode === "entitlement"
                  ? "Entitlement *"
                  : "Adjustment amount *"}
              </span>
              <input
                type="number"
                step="0.5"
                className="field-input"
                placeholder={
                  balanceMode === "adjustment" ? "e.g. 1 or -1" : "e.g. 12"
                }
                {...balanceForm.register("amount")}
              />
              <FormError value={balanceForm.formState.errors.amount} />
            </label>
          </div>
          {balanceMode === "adjustment" && (
            <label>
              <span className="field-label">Reason *</span>
              <textarea
                rows="3"
                className="field-input"
                {...balanceForm.register("reason")}
              />
              <FormError value={balanceForm.formState.errors.reason} />
            </label>
          )}
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setBalanceOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={manageBalance.isPending}>
              {balanceMode === "entitlement"
                ? "Save entitlement"
                : "Apply adjustment"}
            </Button>
          </div>
        </form>
      </Modal>
      <Modal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        title="Request leave"
        description="Dates and duration are validated by the backend."
      >
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => submit.mutate(values))}
        >
          <label>
            <span className="field-label">Leave type *</span>
            <select className="field-input" {...form.register("leaveTypeId")}>
              <option value="">Select type</option>
              {types.data?.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
            <FormError value={form.formState.errors.leaveTypeId} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="field-label">Start date *</span>
              <input
                type="date"
                className="field-input"
                {...form.register("startDate")}
              />
              <FormError value={form.formState.errors.startDate} />
            </label>
            <label>
              <span className="field-label">End date *</span>
              <input
                type="date"
                className="field-input"
                {...form.register("endDate")}
              />
              <FormError value={form.formState.errors.endDate} />
            </label>
          </div>
          <label>
            <span className="field-label">Reason *</span>
            <textarea
              rows="4"
              className="field-input"
              {...form.register("reason")}
            />
            <FormError value={form.formState.errors.reason} />
          </label>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRequestOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submit.isPending}>
              Submit request
            </Button>
          </div>
        </form>
      </Modal>
      <Modal
        open={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        title="Reject leave request"
        description="A rejection reason is required and will be shown to the employee."
      >
        <textarea
          autoFocus
          className="field-input"
          rows="4"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Reason for rejection"
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setRejecting(null)}>
            Cancel
          </Button>
          <Button
            disabled={!rejectReason.trim()}
            loading={transition.isPending}
            onClick={() =>
              transition.mutate({
                id: rejecting.id,
                action: "reject",
                reason: rejectReason.trim(),
              })
            }
          >
            Reject request
          </Button>
        </div>
      </Modal>
    </>
  );
}
function Tab({ active, children, ...props }) {
  return (
    <button
      className={cx(
        "rounded-lg px-3 py-2 text-sm font-medium",
        active
          ? "bg-primary-50 text-primary-700"
          : "text-neutral-500 hover:bg-neutral-50",
      )}
      {...props}
    >
      {children}
    </button>
  );
}
function FormError({ value }) {
  return value ? (
    <span className="mt-1 block text-xs text-red-600">{value.message}</span>
  ) : null;
}
