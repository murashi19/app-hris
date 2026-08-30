import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Plus, UserRoundCog } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/ui/Feedback";
import { Modal } from "../../components/ui/Modal";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { useToast } from "../../app/ToastProvider";
import { api, apiMessage } from "../../lib/api";
import { useAuth } from "../auth/AuthProvider";

export function OrganizationPage() {
  const [dialog, setDialog] = useState(null);
  const [name, setName] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const { hasPermission } = useAuth();
  const toast = useToast();
  const client = useQueryClient();
  const departments = useQuery({
    queryKey: ["departments"],
    queryFn: () => api.get("/departments").then((r) => r.data.data),
    enabled: hasPermission("department.read"),
  });
  const positions = useQuery({
    queryKey: ["positions"],
    queryFn: () => api.get("/positions").then((r) => r.data.data),
    enabled: hasPermission("position.read"),
  });
  const create = useMutation({
    mutationFn: () =>
      dialog === "department"
        ? api.post("/departments", { name, isActive: true })
        : api.post("/positions", {
            name,
            departmentId: departmentId ? Number(departmentId) : null,
            isActive: true,
          }),
    onSuccess: () => {
      toast.success(
        `${dialog === "department" ? "Department" : "Position"} created successfully.`,
      );
      client.invalidateQueries({
        queryKey: [dialog === "department" ? "departments" : "positions"],
      });
      setDialog(null);
      setName("");
      setDepartmentId("");
    },
    onError: (error) =>
      toast.error(apiMessage(error, "Unable to create master data")),
  });
  return (
    <>
      <PageHeader
        title="Organization"
        description="Maintain departments and positions used by employee records."
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <MasterPanel
          title="Departments"
          icon={Building2}
          items={departments.data}
          query={departments}
          canManage={hasPermission("department.manage")}
          onAdd={() => setDialog("department")}
          renderMeta={() => "Organizational unit"}
        />
        <MasterPanel
          title="Positions"
          icon={UserRoundCog}
          items={positions.data}
          query={positions}
          canManage={hasPermission("position.manage")}
          onAdd={() => setDialog("position")}
          renderMeta={(item) => item.department?.name ?? "Company-wide"}
        />
      </div>
      <Modal
        open={Boolean(dialog)}
        onClose={() => setDialog(null)}
        title={`Add ${dialog ?? "item"}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) create.mutate();
          }}
          className="space-y-4"
        >
          <label>
            <span className="field-label">Name *</span>
            <input
              autoFocus
              className="field-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          {dialog === "position" && (
            <label>
              <span className="field-label">Department</span>
              <select
                className="field-input"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
              >
                <option value="">Company-wide</option>
                {departments.data?.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDialog(null)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={create.isPending}>
              Create
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
function MasterPanel({
  title,
  icon: Icon,
  items,
  query,
  canManage,
  onAdd,
  renderMeta,
}) {
  return (
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div className="flex items-center gap-2">
          <Icon className="size-5 text-primary-600" />
          <h2 className="font-semibold">{title}</h2>
        </div>
        {canManage && (
          <Button variant="secondary" onClick={onAdd}>
            <Plus className="size-4" />
            Add
          </Button>
        )}
      </div>
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState retry={query.refetch} />
      ) : !items?.length ? (
        <EmptyState title={`No ${title.toLowerCase()} yet`} />
      ) : (
        <div className="divide-y">
          {items.map((item) => (
            <div
              className="flex items-center justify-between px-5 py-4"
              key={item.id}
            >
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="mt-1 text-xs text-neutral-500">
                  {renderMeta(item)}
                </p>
              </div>
              <StatusBadge status={item.isActive ? "ACTIVE" : "INACTIVE"} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
