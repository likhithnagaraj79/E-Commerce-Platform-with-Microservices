import React from 'react';
import { Link } from 'react-router-dom';
import { XMarkIcon, MinusIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { useAppDispatch, useAppSelector } from '../../store';
import { updateQuantity, removeFromCart } from '../../store/slices/cartSlice';

export default function CartSidebar({ onClose }: { onClose?: () => void }) {
  const dispatch = useAppDispatch();
  const { items, totalAmount } = useAppSelector((s) => s.cart);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="text-lg font-semibold">Cart ({items.length})</h2>
        {onClose && (
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <XMarkIcon className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {items.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-3xl mb-2">🛒</p>
            <p>Your cart is empty</p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.productId} className="flex gap-3">
              {item.product.imageUrls[0] && (
                <img
                  src={item.product.imageUrls[0]}
                  alt={item.product.name}
                  className="w-16 h-16 object-cover rounded-lg shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.product.name}</p>
                <p className="text-primary-600 font-semibold">${item.product.price.toFixed(2)}</p>

                <div className="flex items-center gap-2 mt-1">
                  <button
                    onClick={() => dispatch(updateQuantity({ productId: item.productId, quantity: item.quantity - 1 }))}
                    className="p-1 border rounded hover:bg-gray-50"
                  >
                    <MinusIcon className="h-3 w-3" />
                  </button>
                  <span className="text-sm font-medium w-6 text-center">{item.quantity}</span>
                  <button
                    onClick={() => dispatch(updateQuantity({ productId: item.productId, quantity: item.quantity + 1 }))}
                    disabled={item.quantity >= item.product.availableQuantity}
                    className="p-1 border rounded hover:bg-gray-50 disabled:opacity-40"
                  >
                    <PlusIcon className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => dispatch(removeFromCart(item.productId))}
                    className="ml-auto text-red-400 hover:text-red-600 p-1"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {items.length > 0 && (
        <div className="p-4 border-t">
          <div className="flex justify-between font-semibold mb-4">
            <span>Total</span>
            <span>${totalAmount.toFixed(2)}</span>
          </div>
          <Link
            to="/checkout"
            onClick={onClose}
            className="btn-primary w-full text-center block"
          >
            Checkout
          </Link>
        </div>
      )}
    </div>
  );
}
