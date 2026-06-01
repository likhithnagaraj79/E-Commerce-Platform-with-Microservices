import React from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store';
import { updateQuantity, removeFromCart, clearCart } from '../store/slices/cartSlice';
import { TrashIcon, MinusIcon, PlusIcon } from '@heroicons/react/24/outline';

export default function CartPage() {
  const dispatch = useAppDispatch();
  const { items, totalAmount, totalItems } = useAppSelector((s) => s.cart);
  const { user } = useAppSelector((s) => s.auth);

  if (items.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-6xl mb-4">🛒</p>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
        <p className="text-gray-500 mb-6">Add some products to get started!</p>
        <Link to="/products" className="btn-primary">Browse Products</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Shopping Cart ({totalItems} items)</h1>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div key={item.productId} className="card p-4 flex gap-4">
              {item.product.imageUrls[0] && (
                <img
                  src={item.product.imageUrls[0]}
                  alt={item.product.name}
                  className="w-24 h-24 object-cover rounded-lg shrink-0"
                />
              )}

              <div className="flex-1">
                <Link
                  to={`/products/${item.productId}`}
                  className="font-medium hover:text-primary-600 transition-colors"
                >
                  {item.product.name}
                </Link>
                <p className="text-sm text-gray-400">{item.product.brand}</p>
                <p className="text-primary-600 font-semibold">${item.product.price.toFixed(2)}</p>
              </div>

              <div className="flex flex-col items-end gap-3">
                <button
                  onClick={() => dispatch(removeFromCart(item.productId))}
                  className="text-red-400 hover:text-red-600"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>

                <div className="flex items-center border rounded-lg">
                  <button
                    onClick={() => dispatch(updateQuantity({ productId: item.productId, quantity: item.quantity - 1 }))}
                    className="px-2 py-1 hover:bg-gray-50"
                  >
                    <MinusIcon className="h-3 w-3" />
                  </button>
                  <span className="px-3 py-1 text-sm font-medium">{item.quantity}</span>
                  <button
                    onClick={() => dispatch(updateQuantity({ productId: item.productId, quantity: item.quantity + 1 }))}
                    disabled={item.quantity >= item.product.availableQuantity}
                    className="px-2 py-1 hover:bg-gray-50 disabled:opacity-40"
                  >
                    <PlusIcon className="h-3 w-3" />
                  </button>
                </div>

                <p className="font-semibold">${(item.product.price * item.quantity).toFixed(2)}</p>
              </div>
            </div>
          ))}

          <button
            onClick={() => dispatch(clearCart())}
            className="text-sm text-red-500 hover:text-red-700"
          >
            Clear cart
          </button>
        </div>

        {/* Order summary */}
        <div className="card p-6 h-fit">
          <h2 className="font-semibold text-lg mb-4">Order Summary</h2>

          <div className="space-y-2 text-sm mb-4">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>${totalAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Shipping</span>
              <span className="text-green-600">Free</span>
            </div>
            <div className="flex justify-between font-bold text-base border-t pt-2">
              <span>Total</span>
              <span>${totalAmount.toFixed(2)}</span>
            </div>
          </div>

          {user ? (
            <Link to="/checkout" className="btn-primary w-full text-center block">
              Proceed to Checkout
            </Link>
          ) : (
            <div className="space-y-2">
              <Link to="/login" className="btn-primary w-full text-center block">
                Login to Checkout
              </Link>
              <p className="text-xs text-gray-400 text-center">
                Or{' '}
                <Link to="/register" className="text-primary-600 hover:underline">
                  create an account
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
