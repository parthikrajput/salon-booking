import type { TextareaHTMLAttributes } from "react";
import { FieldFrame, type FieldText } from "./Field";

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange"> & FieldText & {
  onChange: (value: string) => void;
};

export function TextAreaField({ label, hint, error, onChange, ...textarea }: Props) {
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      {(control) => <textarea {...textarea} {...control} onChange={(e) => onChange(e.target.value)} />}
    </FieldFrame>
  );
}
