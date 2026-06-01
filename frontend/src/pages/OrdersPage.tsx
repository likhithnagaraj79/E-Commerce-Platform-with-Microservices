import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store';
import { fetchUserOrders } from '../store/slices/orderSlice';
import OrderStatusBadge from '../components/order/OrderStatusBadge';
import { OrderStatus } from '../types';
import Skeleton from 'react-loading-skeleton';
import { format } from 'date-fns';

export default function OrdersPage() {
  const dispatch = useAppDispatch();
  const { orders, loading } = useAppSelector((s) => s.orders);
  const { user } = useAppSelector((s) => s.auth);

  useEffect(() => {
    if (user?.id) dispatch(fetchUserOrders({ userId: user.id }));
  }, [dispatch, user?.id]);

  if (loading) return <Skeleton count={5} height={80} className="mb-3" />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">My Orders</h1>

      {!orders || orders.content.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-4">📦</p>
          <p className="text-gray-500 text-lg mb-4">No orders yet</p>
          <Link to="/products" className="btn-primary">Start Shopping</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.content.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="card p-4 block hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-400 font-mono">#{order.id.substring(0, 8)}</p>
                  <p className="font-semibold text-gray-900 mt-1">
                    {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                    {order.items[0] && ` — ${order.items[0].productName}${order.items.length > 1 ? ` +${order.items.length - 1} more` : ''}`}
                  </p>
                  <p className="text-sm text-gray-400 mt-1">
                    {format(new Date(order.createdAt), 'MMM d, yyyy')}
                  </p>
                </div>
                <div className="text-right">
                  <OrderStatusBadge status={order.status as OrderStatus} />
                  <p className="font-bold text-gray-900 mt-2">${order.totalAmount.toFixed(2)}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
