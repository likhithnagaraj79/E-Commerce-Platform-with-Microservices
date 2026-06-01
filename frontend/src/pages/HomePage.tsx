import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store';
import { fetchProducts } from '../store/slices/productSlice';
import ProductGrid from '../components/product/ProductGrid';

export default function HomePage() {
  const dispatch = useAppDispatch();
  const { products, loading } = useAppSelector((s) => s.products);

  useEffect(() => {
    dispatch(fetchProducts({ page: 0, size: 8 }));
  }, [dispatch]);

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="bg-gradient-to-r from-primary-500 to-primary-700 rounded-2xl p-10 text-white text-center">
        <h1 className="text-4xl font-bold mb-4">Welcome to ShopMicro</h1>
        <p className="text-xl text-primary-100 mb-8">
          Amazon-scale shopping, powered by microservices
        </p>
        <Link
          to="/products"
          className="bg-white text-primary-600 font-semibold px-8 py-3 rounded-full hover:bg-primary-50 transition-colors inline-block"
        >
          Shop Now
        </Link>
      </section>

      {/* Features */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: '⚡', title: 'Fast Delivery', desc: 'Same-day shipping available' },
          { icon: '🔒', title: 'Secure Payments', desc: 'Powered by Stripe' },
          { icon: '↩️', title: 'Easy Returns', desc: '30-day return policy' },
          { icon: '💬', title: '24/7 Support', desc: 'Always here to help' },
        ].map((f) => (
          <div key={f.title} className="card p-4 text-center">
            <span className="text-3xl">{f.icon}</span>
            <h3 className="font-semibold mt-2 text-sm">{f.title}</h3>
            <p className="text-xs text-gray-500 mt-1">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* Featured Products */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Featured Products</h2>
          <Link to="/products" className="text-primary-600 hover:text-primary-700 font-medium text-sm">
            View all →
          </Link>
        </div>
        <ProductGrid products={products?.content ?? []} loading={loading} />
      </section>
    </div>
  );
}
