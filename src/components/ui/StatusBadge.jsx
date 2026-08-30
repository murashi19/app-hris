import { cx } from "../../lib/format";

const styles = {
  ACTIVE: "bg-green-50 text-green-700 ring-green-600/20",
  APPROVED: "bg-green-50 text-green-700 ring-green-600/20",
  PRESENT: "bg-green-50 text-green-700 ring-green-600/20",
  PENDING: "bg-amber-50 text-amber-700 ring-amber-600/20",
  PENDING_MANAGER: "bg-amber-50 text-amber-700 ring-amber-600/20",
  PENDING_HR: "bg-blue-50 text-blue-700 ring-blue-600/20",
  LATE: "bg-amber-50 text-amber-700 ring-amber-600/20",
  REJECTED: "bg-red-50 text-red-700 ring-red-600/20",
  ABSENT: "bg-red-50 text-red-700 ring-red-600/20",
  TERMINATED: "bg-red-50 text-red-700 ring-red-600/20",
  INACTIVE: "bg-neutral-100 text-neutral-600 ring-neutral-500/20",
  CANCELLED: "bg-neutral-100 text-neutral-600 ring-neutral-500/20",
};
export function StatusBadge({ status }) {
  const label = String(status ?? "Unknown").replaceAll("_", " ");
  return (
    <span
      className={cx(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        styles[status] ?? "bg-neutral-100 text-neutral-600 ring-neutral-500/20",
      )}
    >
      {label}
    </span>
  );
}
