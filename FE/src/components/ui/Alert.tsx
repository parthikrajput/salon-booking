import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export type Status = "success" | "warning" | "danger" | "info";

export const statusStyles: Record<Status, string> = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
};

const icons: Record<Status, IconName> = {
  success: "check",
  warning: "warning",
  danger: "warning",
  info: "info",
};

export function Alert({ type, children, action }: { type: Status; children: ReactNode; action?: ReactNode }) {
  const urgent = type === "danger" || type === "warning";
  return (
    <div role={urgent ? "alert" : "status"} className={`flex flex-wrap items-center gap-3 rounded-control p-3 text-sm ${statusStyles[type]}`}>
      <Icon name={icons[type]} />
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}
