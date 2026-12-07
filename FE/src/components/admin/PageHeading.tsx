// The page title is in the top bar; this holds the page's note and main action.
export function PageHeading({ note, action }: { note?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-end gap-3">
      {note && <p className="min-w-0 flex-1 basis-60 text-sm text-ink-soft">{note}</p>}
      {action}
    </div>
  );
}
