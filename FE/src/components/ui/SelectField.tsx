import type { SelectHTMLAttributes } from "react";
import { FieldFrame, type FieldText } from "./Field";

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange"> & FieldText & {
  onChange: (value: string) => void;
};

export function SelectField({ label, hint, error, onChange, children, ...select }: Props) {
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      {(control) => (
        <select {...select} {...control} onChange={(e) => onChange(e.target.value)}>{children}</select>
      )}
    </FieldFrame>
  );
}
