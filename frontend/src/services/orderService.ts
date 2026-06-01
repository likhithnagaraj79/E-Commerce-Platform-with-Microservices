import api from './api';
import { Order, PageResponse } from '../types';

interface CreateOrderPayload {
  items: { productId: string; quantity: number }[];
  shippingAddress: Record<string, string>;
  notes?: string;
}

export const orderService = {
  async placeOrder(data: CreateOrderPayload, userId: string): Promise<Order> {
    const res = await api.post<Order>('/api/v1/orders', data, {
      headers: { 'X-User-Id': userId },
    });
    return res.data;
  },

  async getOrder(orderId: string, userId: string): Promise<Order> {
    const res = await api.get<Order>(`/api/v1/orders/${orderId}`, {
      headers: { 'X-User-Id': userId },
    });
    return res.data;
  },

  async getUserOrders(userId: string, page = 0, size = 10): Promise<PageResponse<Order>> {
    const res = await api.get<PageResponse<Order>>('/api/v1/orders', {
      headers: { 'X-User-Id': userId },
      params: { page, size },
    });
    return res.data;
  },

  async cancelOrder(orderId: string, userId: string): Promise<Order> {
    const res = await api.post<Order>(`/api/v1/orders/${orderId}/cancel`, null, {
      headers: { 'X-User-Id': userId },
    });
    return res.data;
  },
};
