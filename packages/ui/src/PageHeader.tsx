import type { ReactNode } from "react";

export type PageHeaderProps = {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export function PageHeader({ title, subtitle, actions, className }: PageHeaderProps) {
  const classes = ["vd-page-header", className ?? ""].filter(Boolean).join(" ");
  return (
    <header className={classes}>
      <div className="vd-page-header-copy">
        <h1 className="vd-page-title">{title}</h1>
        {subtitle ? <p className="vd-page-subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="vd-page-actions">{actions}</div> : null}
    </header>
  );
}
