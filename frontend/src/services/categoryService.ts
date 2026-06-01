import api from './api';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  parentId?: string;
  parentName?: string;
}

export const categoryService = {
  async getCategories(rootOnly = false): Promise<Category[]> {
    const res = await api.get<Category[]>('/api/v1/categories', {
      params: { rootOnly },
    });
    return res.data;
  },

  async getCategory(id: string): Promise<Category> {
    const res = await api.get<Category>(`/api/v1/categories/${id}`);
    return res.data;
  },
};
