"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Alert } from "../ui/Alert";
import { Dialog } from "../ui/Dialog";
import { SidePanel } from "../ui/SidePanel";

// Add and edit forms: a side panel that asks before throwing away typed changes.
export function EditorPanel({ open, title, saveLabel, dirty, busy, error, onSubmit, onClose, children }: {
  open: boolean;
  title: string;
  saveLabel: string;
  dirty: boolean;
  busy: boolean;
  error: string;
  onSubmit: (event: FormEvent) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const [asking, setAsking] = useState(false);
  const formId = useId();
  const requestClose = () => (dirty ? setAsking(true) : onClose());

  return (
    <>
      {/* Listed first so that closing it returns focus to the panel before the panel closes. */}
      <Dialog
        open={asking}
        title="Discard your changes?"
        onClose={() => setAsking(false)}
        actions={<>
          <button type="button" className="btn-secondary" onClick={() => setAsking(false)}>Keep editing</button>
          <button type="button" className="btn-danger" onClick={() => { setAsking(false); onClose(); }}>Discard changes</button>
        </>}
      >
        <p className="text-sm">What you typed in &quot;{title}&quot; has not been saved.</p>
      </Dialog>
      <SidePanel
        open={open}
        title={title}
        onClose={requestClose}
        actions={<>
          {error && <div className="w-full"><Alert type="danger">{error}</Alert></div>}
          <button type="button" className="btn-secondary" onClick={requestClose}>Cancel</button>
          <button type="submit" form={formId} disabled={busy} className="btn-dark">{saveLabel}</button>
        </>}
      >
        <form id={formId} onSubmit={onSubmit} className="grid grid-cols-1 gap-4 *:min-w-0">{children}</form>
      </SidePanel>
    </>
  );
}
