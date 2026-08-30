export function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-ID", { dateStyle: "medium" }).format(
    new Date(value),
  );
}

export function formatDateTime(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}
