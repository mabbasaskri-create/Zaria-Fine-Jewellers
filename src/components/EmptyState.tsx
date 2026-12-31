import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  children?: ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionTo,
  children,
}: EmptyStateProps) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon" aria-hidden="true">
        <Icon size={26} strokeWidth={1.4} />
      </span>
      <h2 className="empty-state__title">{title}</h2>
      <p className="empty-state__text">{description}</p>
      {actionLabel && actionTo ? (
        <Link to={actionTo} className="btn btn--dark">
          {actionLabel}
        </Link>
      ) : null}
      {children}
    </div>
  );
}
