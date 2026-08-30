import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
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
import { cx, formatDateTime } from "../../lib/format";
import { useAuth } from "../auth/AuthProvider";

export function AdminPage() {
  const [tab, setTab] = useState("users");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", roleIds: [] });
  const { hasPermission } = useAuth();
  const toast = useToast();
  const client = useQueryClient();
  const users = useQuery({
    queryKey: ["admin-users", page],
    queryFn: () =>
      api
        .get("/admin/users", { params: { page, limit: 10 } })
        .then((r) => r.data),
    enabled: tab === "users",
  });
  const roles = useQuery({
    queryKey: ["roles"],
    queryFn: () => api.get("/admin/roles").then((r) => r.data.data),
    enabled: tab === "roles" || open,
  });
  const audit = useQuery({
    queryKey: ["audit-logs", page],
    queryFn: () =>
      api
        .get("/audit-logs", { params: { page, limit: 10 } })
        .then((r) => r.data),
    enabled: tab === "audit" && hasPermission("audit.read"),
  });
  const create = useMutation({
    mutationFn: () =>
      api.post("/admin/users", {
        email: form.email,
        password: form.password,
        roleIds: form.roleIds,
        isActive: true,
      }),
    onSuccess: () => {
      toast.success("User created successfully.");
      client.invalidateQueries({ queryKey: ["admin-users"] });
      setOpen(false);
      setForm({ email: "", password: "", roleIds: [] });
    },
    onError: (error) => toast.error(apiMessage(error, "Unable to create user")),
  });
  return (
    <>
      <PageHeader
        title="Administration"
        description="Manage application users, roles, permissions, and audit activity."
        action={
          tab === "users" && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="size-4" />
              Add user
            </Button>
          )
        }
      />
      <div className="panel overflow-hidden">
        <div className="flex gap-1 border-b p-2">
          <Tab
            active={tab === "users"}
            onClick={() => {
              setTab("users");
              setPage(1);
            }}
          >
            Users
          </Tab>
          <Tab active={tab === "roles"} onClick={() => setTab("roles")}>
            Roles & permissions
          </Tab>
          {hasPermission("audit.read") && (
            <Tab
              active={tab === "audit"}
              onClick={() => {
                setTab("audit");
                setPage(1);
              }}
            >
              Audit logs
            </Tab>
          )}
        </div>
        {tab === "users" && <UsersPanel query={users} onPage={setPage} />}
        {tab === "roles" && <RolesPanel query={roles} />}
        {tab === "audit" && <AuditPanel query={audit} onPage={setPage} />}
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add application user"
        description="Create login credentials and assign initial roles."
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <label>
            <span className="field-label">Email *</span>
            <input
              type="email"
              className="field-input"
              value={form.email}
              onChange={(e) =>
                setForm((value) => ({ ...value, email: e.target.value }))
              }
              required
            />
          </label>
          <label>
            <span className="field-label">Temporary password *</span>
            <input
              type="password"
              minLength="8"
              className="field-input"
              value={form.password}
              onChange={(e) =>
                setForm((value) => ({ ...value, password: e.target.value }))
              }
              required
            />
            <span className="mt-1 block text-xs text-neutral-500">
              Use at least 8 characters.
            </span>
          </label>
          <fieldset>
            <legend className="field-label">Roles</legend>
            <div className="space-y-2 rounded-lg border p-3">
              {roles.data?.map((role) => (
                <label key={role.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.roleIds.includes(role.id)}
                    onChange={(e) =>
                      setForm((value) => ({
                        ...value,
                        roleIds: e.target.checked
                          ? [...value.roleIds, role.id]
                          : value.roleIds.filter((id) => id !== role.id),
                      }))
                    }
                  />
                  {role.name}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={create.isPending}>
              Create user
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
function UsersPanel({ query, onPage }) {
  if (query.isLoading) return <LoadingState />;
  if (query.isError) return <ErrorState retry={query.refetch} />;
  if (!query.data.data.length) return <EmptyState title="No users" />;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
            <tr>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Roles</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {query.data.data.map((user) => (
              <tr key={user.id}>
                <td className="px-4 py-3 font-medium">{user.email}</td>
                <td className="px-4 py-3 text-neutral-600">
                  {user.employee?.fullName ?? "Not linked"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {user.roles?.map((role) => (
                      <span
                        className="rounded-full bg-primary-50 px-2 py-1 text-xs text-primary-700"
                        key={role.id}
                      >
                        {role.name}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={user.isActive ? "ACTIVE" : "INACTIVE"} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination meta={query.data.meta} onPage={onPage} />
    </>
  );
}
function RolesPanel({ query }) {
  if (query.isLoading) return <LoadingState />;
  if (query.isError) return <ErrorState retry={query.refetch} />;
  return (
    <div className="grid gap-4 p-4 lg:grid-cols-2">
      {query.data?.map((role) => (
        <div className="rounded-lg border p-4" key={role.id}>
          <h3 className="font-semibold">{role.name}</h3>
          <p className="mt-1 text-sm text-neutral-500">{role.description}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {role.permissions?.map((permission) => (
              <span
                className="rounded-md bg-neutral-100 px-2 py-1 text-xs text-neutral-600"
                key={permission.id}
              >
                {permission.code}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
function AuditPanel({ query, onPage }) {
  if (query.isLoading) return <LoadingState />;
  if (query.isError) return <ErrorState retry={query.refetch} />;
  if (!query.data.data.length) return <EmptyState title="No audit activity" />;
  return (
    <>
      <div className="divide-y">
        {query.data.data.map((entry) => (
          <div
            className="grid gap-2 px-5 py-4 sm:grid-cols-[1fr_1fr_auto]"
            key={entry.id}
          >
            <div>
              <p className="font-medium">{entry.action}</p>
              <p className="text-xs text-neutral-500">
                Actor user #{entry.actorUserId ?? "system"}
              </p>
            </div>
            <p className="text-sm text-neutral-600">
              {entry.entityType} #{entry.entityId}
            </p>
            <p className="text-xs text-neutral-400">
              {formatDateTime(entry.createdAt)}
            </p>
          </div>
        ))}
      </div>
      <Pagination meta={query.data.meta} onPage={onPage} />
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
