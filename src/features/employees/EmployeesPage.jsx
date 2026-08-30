import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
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
import { api, apiMessage } from "../../lib/api";
import { formatDate } from "../../lib/format";
import { useToast } from "../../app/ToastProvider";
import { useAuth } from "../auth/AuthProvider";

const schema = z.object({
  userId: z.string(),
  employeeNumber: z.string().min(1),
  fullName: z.string().min(2),
  email: z.email(),
  phone: z.string(),
  joinDate: z.string().min(1),
  employmentType: z.string().min(1),
  status: z.enum(["ACTIVE", "INACTIVE", "TERMINATED"]),
  departmentId: z.string(),
  positionId: z.string(),
  managerId: z.string(),
});
const defaults = {
  userId: "",
  employeeNumber: "",
  fullName: "",
  email: "",
  phone: "",
  joinDate: "",
  employmentType: "FULL_TIME",
  status: "ACTIVE",
  departmentId: "",
  positionId: "",
  managerId: "",
};

export function EmployeesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const { hasPermission } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["employees", { page, search }],
    queryFn: () =>
      api
        .get("/employees", { params: { page, limit: 10, search } })
        .then((r) => r.data),
  });
  const departments = useQuery({
    queryKey: ["departments"],
    queryFn: () => api.get("/departments").then((r) => r.data.data),
  });
  const positions = useQuery({
    queryKey: ["positions"],
    queryFn: () => api.get("/positions").then((r) => r.data.data),
  });
  const availableUsers = useQuery({
    queryKey: ["employees", "available-users"],
    queryFn: () =>
      api.get("/employees/available-users").then((r) => r.data.data),
    enabled: open && hasPermission("employee.create"),
  });
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });
  const create = useMutation({
    mutationFn: (values) =>
      api.post("/employees", {
        ...values,
        userId: values.userId ? Number(values.userId) : null,
        departmentId: values.departmentId ? Number(values.departmentId) : null,
        positionId: values.positionId ? Number(values.positionId) : null,
        managerId: values.managerId ? Number(values.managerId) : null,
      }),
    onSuccess: () => {
      toast.success("Employee created successfully.");
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      queryClient.invalidateQueries({
        queryKey: ["employees", "available-users"],
      });
      setOpen(false);
      form.reset(defaults);
    },
    onError: (error) =>
      toast.error(apiMessage(error, "Failed to create employee")),
  });
  return (
    <>
      <PageHeader
        title="Employees"
        description="Manage employee information and employment data."
        action={
          hasPermission("employee.create") && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="size-4" />
              Add employee
            </Button>
          )
        }
      />
      <div className="panel overflow-hidden">
        <div className="border-b p-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-2.5 size-4 text-neutral-400" />
            <input
              className="field-input pl-9"
              placeholder="Search employees..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>
        {query.isLoading ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState retry={query.refetch} />
        ) : query.data.data.length === 0 ? (
          <EmptyState
            title="No employees found"
            description={
              search
                ? "Try changing your search."
                : "Employees created by HR will appear here."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Position</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {query.data.data.map((employee) => (
                  <tr key={employee.id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3">
                      <p className="font-medium">{employee.fullName}</p>
                      <p className="text-xs text-neutral-500">
                        {employee.employeeNumber} · {employee.email}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {employee.department?.name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {employee.position?.name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {formatDate(employee.joinDate)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={employee.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={query.data?.meta} onPage={setPage} />
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add employee"
        description="Create the employee's personnel record."
      >
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={form.handleSubmit((values) => create.mutate(values))}
        >
          <Field
            label="Employee number"
            error={form.formState.errors.employeeNumber}
            input={
              <input
                className="field-input"
                {...form.register("employeeNumber")}
              />
            }
          />
          <Field
            label="Application user (optional)"
            input={
              <select className="field-input" {...form.register("userId")}>
                <option value="">Not linked</option>
                {availableUsers.data?.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.email}
                  </option>
                ))}
              </select>
            }
          />
          {availableUsers.isError && (
            <p className="text-xs text-red-600 sm:col-span-2">
              Application users could not be loaded. Try reopening this form.
            </p>
          )}
          <Field
            label="Full name"
            error={form.formState.errors.fullName}
            input={
              <input className="field-input" {...form.register("fullName")} />
            }
          />
          <Field
            label="Email"
            error={form.formState.errors.email}
            input={
              <input
                type="email"
                className="field-input"
                {...form.register("email")}
              />
            }
          />
          <Field
            label="Phone"
            input={
              <input className="field-input" {...form.register("phone")} />
            }
          />
          <Field
            label="Join date"
            input={
              <input
                type="date"
                className="field-input"
                {...form.register("joinDate")}
              />
            }
          />
          <Field
            label="Employment type"
            input={
              <select
                className="field-input"
                {...form.register("employmentType")}
              >
                <option value="FULL_TIME">Full time</option>
                <option value="PART_TIME">Part time</option>
                <option value="CONTRACT">Contract</option>
              </select>
            }
          />
          <Field
            label="Department"
            input={
              <select
                className="field-input"
                {...form.register("departmentId")}
              >
                <option value="">Not assigned</option>
                {departments.data?.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            }
          />
          <Field
            label="Position"
            input={
              <select className="field-input" {...form.register("positionId")}>
                <option value="">Not assigned</option>
                {positions.data?.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            }
          />
          <Field
            label="Manager"
            input={
              <select className="field-input" {...form.register("managerId")}>
                <option value="">Not assigned</option>
                {query.data?.data?.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.fullName}
                  </option>
                ))}
              </select>
            }
          />
          <Field
            label="Status"
            input={
              <select className="field-input" {...form.register("status")}>
                <option>ACTIVE</option>
                <option>INACTIVE</option>
                <option>TERMINATED</option>
              </select>
            }
          />
          <div className="flex justify-end gap-2 border-t pt-4 sm:col-span-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={create.isPending}>
              Create employee
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
function Field({ label, input, error }) {
  return (
    <label>
      <span className="field-label">{label}</span>
      {input}
      {error && (
        <span className="mt-1 block text-xs text-red-600">{error.message}</span>
      )}
    </label>
  );
}
