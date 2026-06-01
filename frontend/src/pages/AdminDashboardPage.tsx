import React, { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store';
import { fetchProducts } from '../store/slices/productSlice';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const mockStats = [
  { name: 'Jan', orders: 400 },
  { name: 'Feb', orders: 620 },
  { name: 'Mar', orders: 510 },
  { name: 'Apr', orders: 780 },
  { name: 'May', orders: 920 },
  { name: 'Jun', orders: 1100 },
];

export default function AdminDashboardPage() {
  const dispatch = useAppDispatch();
  const { products } = useAppSelector((s) => s.products);

  useEffect(() => {
    dispatch(fetchProducts({ page: 0, size: 100 }));
  }, [dispatch]);

  const stats = [
    { label: 'Total Products', value: products?.totalElements ?? 0, icon: '📦' },
    { label: 'Active Products', value: products?.content.filter(p => p.status === 'ACTIVE').length ?? 0, icon: '✅' },
    { label: 'Out of Stock', value: products?.content.filter(p => p.availableQuantity === 0).length ?? 0, icon: '⚠️' },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-6">
            <div className="text-3xl mb-2">{s.icon}</div>
            <p className="text-3xl font-bold text-gray-900">{s.value}</p>
            <p className="text-gray-500 text-sm mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="card p-6">
        <h2 className="font-semibold text-lg mb-4">Orders per Month</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={mockStats}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="orders" fill="#f97316" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Products table */}
      <div className="card">
        <div className="p-4 border-b">
          <h2 className="font-semibold">Products</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                {['Name', 'SKU', 'Price', 'Stock', 'Status'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-gray-500 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {products?.content.slice(0, 20).map((p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-gray-400 font-mono text-xs">{p.sku}</td>
                  <td className="px-4 py-3">${p.price.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={p.availableQuantity === 0 ? 'text-red-500' : p.availableQuantity <= 10 ? 'text-amber-500' : 'text-green-600'}>
                      {p.availableQuantity}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      p.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
