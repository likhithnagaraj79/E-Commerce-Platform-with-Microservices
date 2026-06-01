import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store';
import { fetchOrder, cancelOrder } from '../store/slices/orderSlice';
import OrderStatusBadge from '../components/order/OrderStatusBadge';
import { OrderStatus } from '../types';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import Skeleton from 'react-loading-skeleton';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const { currentOrder: order, loading } = useAppSelector((s) => s.orders);
  const { user } = useAppSelector((s) => s.auth);

  useEffect(() => {
    if (id && user?.id) dispatch(fetchOrder({ orderId: id, userId: user.id }));
  }, [id, user?.id, dispatch]);

  const handleCancel = async () => {
    if (!id || !user?.id) return;
    const result = await dispatch(cancelOrder({ orderId: id, userId: user.id }));
    if (cancelOrder.fulfilled.match(result)) {
      toast.success('Order cancelled');
    } else {
      toast.error('Failed to cancel order');
    }
  };

  if (loading) return <Skeleton count={10} />;
  if (!order) return <div className="text-center py-16 text-gray-400">Order not found.</div>;

  const canCancel = !['SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'].includes(order.status);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Order #{order.id.substring(0, 8)}</h1>
          <p className="text-gray-400 text-sm mt-1">{format(new Date(order.createdAt), 'MMMM d, yyyy HH:mm')}</p>
        </div>
        <OrderStatusBadge status={order.status as OrderStatus} />
      </div>

      {/* Items */}
      <div className="card">
        <div className="p-4 border-b">
          <h2 className="font-semibold">Items</h2>
        </div>
        <div className="divide-y">
          {order.items.map((item) => (
            <div key={item.id} className="p-4 flex justify-between items-center">
              <div>
                <p className="font-medium">{item.productName}</p>
                <p className="text-sm text-gray-400">Qty: {item.quantity} × ${item.unitPrice.toFixed(2)}</p>
              </div>
              <p className="font-semibold">${item.subtotal.toFixed(2)}</p>
            </div>
          ))}
        </div>
        <div className="p-4 border-t flex justify-between font-bold text-lg">
          <span>Total</span>
          <span className="text-primary-600">${order.totalAmount.toFixed(2)}</span>
        </div>
      </div>

      {/* Shipping address */}
      <div className="card p-4">
        <h2 className="font-semibold mb-2">Shipping Address</h2>
        <p className="text-gray-600 text-sm">
          {order.shippingAddress.street}, {order.shippingAddress.city},{' '}
          {order.shippingAddress.state} {order.shippingAddress.zipCode},{' '}
          {order.shippingAddress.country}
        </p>
      </div>

      {canCancel && (
        <button
          onClick={handleCancel}
          className="w-full border border-red-300 text-red-600 py-2 rounded-lg hover:bg-red-50 transition-colors font-medium"
        >
          Cancel Order
        </button>
      )}
    </div>
  );
}
