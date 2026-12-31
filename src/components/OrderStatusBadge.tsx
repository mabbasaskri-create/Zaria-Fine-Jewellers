import { ORDER_STATUS_META } from '../lib/constants';
import { cx } from '../lib/format';
import type { OrderStatus } from '../lib/types';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status] ?? ORDER_STATUS_META.pending;
  return (
    <span className={cx('status-badge', `status-badge--${meta.tone}`)}>
      <span className="status-badge__dot" aria-hidden="true" />
      {meta.label}
    </span>
  );
}
