import { api } from '../config/axios.config';
import type { Collection, CreateCollectionDto, UpdateCollectionDto } from '../types/collection';

export const collectionApi = {
  getAll: async (): Promise<Collection[]> => {
    const response = await api.get('/collections');
    return response.data;
  },

  getByPeriod: async (month: string, year: string): Promise<Collection | null> => {
    try {
      const response = await api.get('/collections/by-period', {
        params: { month, year },
      });
      return response.data;
    } catch (err) {
      return null;
    }
  },

  create: async (data: CreateCollectionDto): Promise<Collection> => {
    const response = await api.post('/collections', data);
    return response.data;
  },

  update: async (id: string | number, data: UpdateCollectionDto): Promise<Collection> => {
    const response = await api.patch(`/collections/${id}`, data);
    return response.data;
  },

  delete: async (id: string | number): Promise<void> => {
    await api.del(`/collections/${id}`);
  },

  upsertByPeriod: async (month: string, year: string, data: UpdateCollectionDto): Promise<Collection> => {
    const response = await api.patch('/collections/upsert', data, {
      params: { month, year },
    });
    return response.data;
  },
};
