import { useEffect, type ReactNode } from "react";

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  variant?: "dialog" | "spotlight";
  className?: string;
  children: ReactNode;
};

export function Modal({
  open,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  variant = "dialog",
  className,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const overlayClass =
    variant === "spotlight" ? "vd-overlay vd-overlay-spotlight" : "vd-overlay";
  const dialogClass = [
    variant === "spotlight" ? "vd-modal-spotlight" : "vd-modal",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={overlayClass} onClick={onClose}>
      <div
        className={dialogClass}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
