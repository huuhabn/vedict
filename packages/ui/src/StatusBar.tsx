import type { ReactNode } from "react";

export type StatusBarProps = {
  left: ReactNode;
  right?: ReactNode;
  className?: string;
};

export function StatusBar({ left, right, className }: StatusBarProps) {
  const classes = ["vd-status-bar", className ?? ""].filter(Boolean).join(" ");
  return (
    <footer className={classes}>
      <div className="vd-status-bar-left">{left}</div>
      {right ? <div className="vd-status-bar-right">{right}</div> : null}
    </footer>
  );
}
