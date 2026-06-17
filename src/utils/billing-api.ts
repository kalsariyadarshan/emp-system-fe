import { api } from '../config/axios.config';
import type {
  Billing,
  BillingListResponse,
  CreateBillingDto,
  QueryBillingDto,
  UpdateBillingDto,
} from '../types/billing';

export const billingApi = {
  getAll: async (
    query: QueryBillingDto = {},
  ): Promise<BillingListResponse> => {
    const response = await api.get('/billing', {
      params: query,
    });
    return response.data;
  },

  getById: async (id: string): Promise<Billing> => {
    const response = await api.get(`/billing/${id}`);
    return response.data;
  },

  create: async (data: CreateBillingDto): Promise<Billing> => {
    const response = await api.post('/billing', data);
    return response.data;
  },

  update: async (id: string, data: UpdateBillingDto): Promise<Billing> => {
    const response = await api.patch(`/billing/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.del(`/billing/${id}`);
  },
};
