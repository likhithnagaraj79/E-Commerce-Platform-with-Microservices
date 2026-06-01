import React from 'react';
import { useAppSelector } from '../store';

export default function ProfilePage() {
  const { user } = useAppSelector((s) => s.auth);

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold mb-6">Profile</h1>
      <div className="card p-6">
        <div className="w-16 h-16 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center text-2xl font-bold mb-4">
          {(user as any)?.email?.[0]?.toUpperCase() ?? 'U'}
        </div>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-400">Email</dt>
            <dd className="font-medium">{(user as any)?.email}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-400">Role</dt>
            <dd className="font-medium capitalize">{(user as any)?.role?.toLowerCase()}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-400">User ID</dt>
            <dd className="font-mono text-xs text-gray-500">{(user as any)?.id}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
