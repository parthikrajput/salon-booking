"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
};

// The native element traps focus, closes on Escape and returns focus to the opener.
export function Modal({ open, title, onClose, children, actions, className }: Props & { className: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      opener.current = document.activeElement;
      dialog.showModal();
    }
    if (!open && dialog.open) {
      dialog.close();
      // The content is already gone, so the browser cannot be relied on to return focus.
      (opener.current as HTMLElement | null)?.focus();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // The parent decides whether to close, so it can ask before losing typed text.
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      // A browser may close it anyway (Escape twice); stay open until the parent agrees.
      onClose={() => { if (open) { onClose(); ref.current?.showModal(); } }}
      className={`bg-surface text-charcoal shadow-overlay backdrop:bg-charcoal/60 ${className}`}
    >
      {open && (
        <div className="flex max-h-[inherit] flex-col gap-4 p-4 sm:p-6">
          <h2 id={titleId} className="text-xl">{title}</h2>
          <div className="min-h-0 flex-1 overflow-y-auto p-1">{children}</div>
          {actions && <div className="flex flex-wrap justify-end gap-3">{actions}</div>}
        </div>
      )}
    </dialog>
  );
}

export function Dialog(props: Props) {
  return <Modal {...props} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md rounded-card" />;
}
