import { useId, type InputHTMLAttributes, type ReactNode } from "react";

export type FieldText = { label: string; hint?: string; error?: string };

type ControlProps = {
  id: string;
  className: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

// Label above, optional hint, error below. Shared by input, select and text area.
export function FieldFrame({ label, hint, error, children }: FieldText & {
  children: (control: ControlProps) => ReactNode;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="text-sm">
      <label htmlFor={id} className="block font-medium">{label}</label>
      {hint && <p id={hintId} className="text-ink-soft">{hint}</p>}
      <div className="mt-1">
        {children({
          id,
          className: "field",
          "aria-invalid": Boolean(error),
          "aria-describedby": [hintId, errorId].filter(Boolean).join(" ") || undefined,
        })}
      </div>
      {error && <p id={errorId} role="alert" className="mt-1 text-danger">{error}</p>}
    </div>
  );
}

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & FieldText & {
  onChange: (value: string) => void;
};

export function Field({ label, hint, error, onChange, ...input }: Props) {
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      {(control) => <input {...input} {...control} onChange={(e) => onChange(e.target.value)} />}
    </FieldFrame>
  );
}
