import { api } from '../config/axios.config';
import type {
  CreateGstBillingClientCompanyDto,
  GstBillingClientCompany,
  GstBillingClientCompanyListResponse,
  QueryGstBillingClientCompanyDto,
  UpdateGstBillingClientCompanyDto,
} from '../types/gst-billing-client-company';

export const gstBillingClientCompanyApi = {
  getAll: async (
    query: QueryGstBillingClientCompanyDto = {},
  ): Promise<GstBillingClientCompanyListResponse> => {
    const response = await api.get('/gst-billing-client-company', {
      params: query,
    });
    return response.data;
  },

  getById: async (id: string): Promise<GstBillingClientCompany> => {
    const response = await api.get(`/gst-billing-client-company/${id}`);
    return response.data;
  },

  create: async (
    data: CreateGstBillingClientCompanyDto,
  ): Promise<GstBillingClientCompany> => {
    const response = await api.post('/gst-billing-client-company', data);
    return response.data;
  },

  update: async (
    id: string,
    data: UpdateGstBillingClientCompanyDto,
  ): Promise<GstBillingClientCompany> => {
    const response = await api.patch(`/gst-billing-client-company/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.del(`/gst-billing-client-company/${id}`);
  },
};
