import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/ui/Feedback";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { useToast } from "../../app/ToastProvider";
import { api, apiMessage } from "../../lib/api";
import { cx, formatDateTime } from "../../lib/format";

export function NotificationsPage() {
  const [page, setPage] = useState(1);
  const [unread, setUnread] = useState(false);
  const client = useQueryClient();
  const toast = useToast();
  const query = useQuery({
    queryKey: ["notifications", { page, unread }],
    queryFn: () =>
      api
        .get("/notifications", { params: { page, limit: 10, unread } })
        .then((r) => r.data),
  });
  const read = useMutation({
    mutationFn: (id) => api.post(`/notifications/${id}/read`),
    onSuccess: () => client.invalidateQueries({ queryKey: ["notifications"] }),
    onError: (error) =>
      toast.error(apiMessage(error, "Unable to update notification")),
  });
  return (
    <>
      <PageHeader
        title="Notifications"
        description="Updates from attendance, leave, and administrative workflows."
        action={
          <Button
            variant="secondary"
            onClick={() => {
              setUnread((value) => !value);
              setPage(1);
            }}
          >
            {unread ? "Show all" : "Unread only"}
          </Button>
        }
      />
      <div className="panel overflow-hidden">
        {query.isLoading ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState retry={query.refetch} />
        ) : !query.data.data.length ? (
          <EmptyState
            title="No notifications"
            description={
              unread
                ? "You have no unread notifications."
                : "System updates will appear here."
            }
          />
        ) : (
          <div className="divide-y">
            {query.data.data.map((item) => (
              <div
                key={item.id}
                className={cx(
                  "flex gap-4 p-5",
                  !item.readAt && "bg-primary-50/40",
                )}
              >
                <span
                  className={cx(
                    "mt-0.5 rounded-lg p-2",
                    item.readAt
                      ? "bg-neutral-100 text-neutral-500"
                      : "bg-primary-100 text-primary-700",
                  )}
                >
                  <Bell className="size-4" />
                </span>
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{item.title}</p>
                      <p className="mt-1 text-sm text-neutral-600">
                        {item.message}
                      </p>
                      <p className="mt-2 text-xs text-neutral-400">
                        {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                    {!item.readAt && (
                      <Button
                        variant="ghost"
                        loading={read.isPending && read.variables === item.id}
                        onClick={() => read.mutate(item.id)}
                      >
                        <CheckCheck className="size-4" />
                        Mark read
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <Pagination meta={query.data?.meta} onPage={setPage} />
      </div>
    </>
  );
}
