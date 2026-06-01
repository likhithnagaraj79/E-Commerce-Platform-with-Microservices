import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAppDispatch, useAppSelector } from '../store';
import { placeOrder } from '../store/slices/orderSlice';
import { clearCart } from '../store/slices/cartSlice';
import toast from 'react-hot-toast';

interface CheckoutForm {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  notes: string;
}

export default function CheckoutPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { items, totalAmount } = useAppSelector((s) => s.cart);
  const { user } = useAppSelector((s) => s.auth);
  const { loading } = useAppSelector((s) => s.orders);
  const [step, setStep] = useState<'address' | 'review'>('address');

  const { register, handleSubmit, getValues, formState: { errors } } = useForm<CheckoutForm>();

  if (items.length === 0) {
    navigate('/cart');
    return null;
  }

  const onSubmit = async (data: CheckoutForm) => {
    if (step === 'address') {
      setStep('review');
      return;
    }

    const result = await dispatch(placeOrder({
      data: {
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        shippingAddress: {
          street: data.street,
          city: data.city,
          state: data.state,
          zipCode: data.zipCode,
          country: data.country,
        },
        notes: data.notes || undefined,
      },
      userId: user!.id!,
    }));

    if (placeOrder.fulfilled.match(result)) {
      dispatch(clearCart());
      toast.success('Order placed successfully!');
      navigate(`/orders/${result.payload.id}`);
    } else {
      toast.error('Failed to place order. Please try again.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Checkout</h1>

      {/* Steps indicator */}
      <div className="flex items-center gap-4 mb-8">
        {['address', 'review'].map((s, i) => (
          <React.Fragment key={s}>
            <div className={`flex items-center gap-2 ${step === s ? 'text-primary-600' : 'text-gray-400'}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium ${
                step === s ? 'bg-primary-500 text-white' : 'bg-gray-100'
              }`}>
                {i + 1}
              </div>
              <span className="capitalize font-medium text-sm">{s}</span>
            </div>
            {i < 1 && <div className="flex-1 h-px bg-gray-200" />}
          </React.Fragment>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        {step === 'address' && (
          <div className="card p-6 space-y-4">
            <h2 className="font-semibold text-lg">Shipping Address</h2>

            <div>
              <label className="block text-sm font-medium mb-1">Street Address</label>
              <input
                {...register('street', { required: 'Street is required' })}
                className="input"
                placeholder="123 Main St"
              />
              {errors.street && <p className="text-red-500 text-xs mt-1">{errors.street.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">City</label>
                <input {...register('city', { required: true })} className="input" placeholder="New York" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">State</label>
                <input {...register('state')} className="input" placeholder="NY" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">ZIP Code</label>
                <input {...register('zipCode', { required: true })} className="input" placeholder="10001" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Country</label>
                <input {...register('country', { required: true })} className="input" placeholder="US" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Order Notes (optional)</label>
              <textarea {...register('notes')} className="input" rows={2} placeholder="Special instructions..." />
            </div>

            <button type="submit" className="btn-primary w-full">Continue to Review</button>
          </div>
        )}

        {step === 'review' && (
          <div className="space-y-4">
            <div className="card p-6">
              <h2 className="font-semibold text-lg mb-4">Order Review</h2>

              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.productId} className="flex justify-between items-center text-sm">
                    <span>{item.product.name} × {item.quantity}</span>
                    <span className="font-medium">${(item.product.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t mt-4 pt-4 flex justify-between font-bold">
                <span>Total</span>
                <span className="text-primary-600">${totalAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="card p-4 text-sm">
              <h3 className="font-medium mb-2">Shipping to:</h3>
              <p className="text-gray-600">
                {getValues('street')}, {getValues('city')}, {getValues('state')} {getValues('zipCode')}, {getValues('country')}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep('address')}
                className="btn-secondary flex-1"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex-1"
              >
                {loading ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
