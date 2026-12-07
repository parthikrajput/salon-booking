// The salon's own logo if one was uploaded, otherwise a simple lotus line mark, beside the name.
export function Logo({ name, logoUrl }: { name: string; logoUrl?: string | null }) {
  return (
    <span className="flex min-w-0 items-center gap-2 font-serif text-xl">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className="size-10 shrink-0 rounded-control object-contain" />
      ) : (
        <svg
          viewBox="0 0 48 32"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-7 w-10 shrink-0 text-brass"
        >
          <path d="M24 3c5 5 7 10 7 15s-3 9-7 11c-4-2-7-6-7-11s2-10 7-15z" />
          <path d="M24 29C15 29 8 23 7 11c6 1 10 4 12 8M24 29c9 0 16-6 17-18-6 1-10 4-12 8" />
          <path d="M24 29C14 31 6 28 2 21c4-1 8-1 11 1M24 29c10 2 18-1 22-8-4-1-8-1-11 1" />
        </svg>
      )}
      <span className="min-w-0">{name}</span>
    </span>
  );
}
