import { AlertCircle, Inbox, LoaderCircle } from "lucide-react";
import { Button } from "./Button";

export function LoadingState({ label = "Loading data..." }) {
  return (
    <div className="flex min-h-48 items-center justify-center gap-2 text-neutral-500">
      <LoaderCircle className="size-5 animate-spin" />
      {label}
    </div>
  );
}
export function ErrorState({ message = "Unable to load data.", retry }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-3 p-6 text-center">
      <AlertCircle className="size-8 text-red-500" />
      <div>
        <p className="font-medium">{message}</p>
        <p className="mt-1 text-sm text-neutral-500">Please try again.</p>
      </div>
      {retry && (
        <Button variant="secondary" onClick={retry}>
          Retry
        </Button>
      )}
    </div>
  );
}
export function EmptyState({ title = "No data yet", description, action }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center p-6 text-center">
      <Inbox className="size-9 text-neutral-300" />
      <p className="mt-3 font-medium">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-neutral-500">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
