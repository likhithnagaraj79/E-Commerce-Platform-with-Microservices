import api from './api';
import { Payment } from '../types';

export const paymentService = {
  async processPayment(data: {
    orderId: string;
    userId: string;
    amount: number;
    currency?: string;
    paymentMethodId?: string;
  }): Promise<Payment> {
    const res = await api.post<Payment>('/api/v1/payments/process', data);
    return res.data;
  },

  async getPayment(orderId: string): Promise<Payment> {
    const res = await api.get<Payment>(`/api/v1/payments/order/${orderId}`);
    return res.data;
  },

  async refund(orderId: string, amount: number): Promise<Payment> {
    const res = await api.post<Payment>(`/api/v1/payments/order/${orderId}/refund`, {
      amount: amount.toString(),
    });
    return res.data;
  },
};
