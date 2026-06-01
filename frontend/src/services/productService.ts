import api from './api';
import { PageResponse, Product, SearchFilters } from '../types';

export const productService = {
  async getProducts(page = 0, size = 20, sortBy = 'createdAt'): Promise<PageResponse<Product>> {
    const res = await api.get<PageResponse<Product>>('/api/v1/products', {
      params: { page, size, sortBy },
    });
    return res.data;
  },

  async getProduct(id: string): Promise<Product> {
    const res = await api.get<Product>(`/api/v1/products/${id}`);
    return res.data;
  },

  async getProductsByCategory(categoryId: string, page = 0, size = 20): Promise<PageResponse<Product>> {
    const res = await api.get<PageResponse<Product>>(`/api/v1/products/category/${categoryId}`, {
      params: { page, size },
    });
    return res.data;
  },

  async search(filters: SearchFilters): Promise<PageResponse<Product>> {
    const res = await api.get<PageResponse<Product>>('/api/v1/search', { params: filters });
    return res.data;
  },

  async suggest(prefix: string): Promise<Product[]> {
    const res = await api.get<Product[]>('/api/v1/search/suggest', { params: { prefix } });
    return res.data;
  },

  // Admin
  async createProduct(data: Partial<Product>): Promise<Product> {
    const res = await api.post<Product>('/api/v1/products', data);
    return res.data;
  },

  async updateProduct(id: string, data: Partial<Product>): Promise<Product> {
    const res = await api.put<Product>(`/api/v1/products/${id}`, data);
    return res.data;
  },
};
