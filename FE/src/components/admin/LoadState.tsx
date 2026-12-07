import { Alert } from "../ui/Alert";
import { Skeleton } from "../ui/Skeleton";

// Loading placeholder, or the error with a way to try again.
export function LoadState({ loaded, error, retry }: { loaded: boolean; error: string; retry: () => unknown }) {
  if (error) {
    return (
      <div className="mb-4">
        <Alert type="danger" action={<button type="button" className="btn-secondary" onClick={() => void retry()}>Try again</button>}>
          {error}
        </Alert>
      </div>
    );
  }
  return loaded ? null : <Skeleton />;
}
