import React from 'react';
import { OrderStatus } from '../../types';
import clsx from 'clsx';

const statusConfig: Record<OrderStatus, { label: string; className: string }> = {
  PENDING:            { label: 'Pending',            className: 'bg-yellow-100 text-yellow-800' },
  STOCK_RESERVED:     { label: 'Stock Reserved',     className: 'bg-blue-100 text-blue-800' },
  PAYMENT_PROCESSING: { label: 'Processing Payment', className: 'bg-blue-100 text-blue-800' },
  PAYMENT_CONFIRMED:  { label: 'Payment Confirmed',  className: 'bg-green-100 text-green-800' },
  CONFIRMED:          { label: 'Confirmed',           className: 'bg-green-100 text-green-800' },
  SHIPPED:            { label: 'Shipped',             className: 'bg-purple-100 text-purple-800' },
  DELIVERED:          { label: 'Delivered',           className: 'bg-green-200 text-green-900' },
  CANCELLED:          { label: 'Cancelled',           className: 'bg-red-100 text-red-800' },
  REFUNDED:           { label: 'Refunded',            className: 'bg-gray-100 text-gray-800' },
};

export default function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const config = statusConfig[status] ?? { label: status, className: 'bg-gray-100 text-gray-800' };
  return (
    <span className={clsx('text-xs font-semibold px-2 py-1 rounded-full', config.className)}>
      {config.label}
    </span>
  );
}
