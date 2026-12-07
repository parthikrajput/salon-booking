"use client";

import type { ComponentProps } from "react";
import { Modal } from "./Dialog";
import { Icon } from "./Icon";

// Full screen on a phone, a panel on the right on larger screens.
export function SidePanel({ children, ...props }: Omit<ComponentProps<typeof Modal>, "className">) {
  return (
    <Modal {...props} className="my-0 mr-0 ml-auto h-dvh max-h-dvh w-full max-w-full sm:max-w-lg">
      <button type="button" onClick={props.onClose} aria-label="Close panel" className="absolute top-3 right-3 flex size-11 items-center justify-center">
        <Icon name="close" />
      </button>
      {children}
    </Modal>
  );
}
