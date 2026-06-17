import { api } from '../config/axios.config';
import type {
  ClientCompany,
  CreateClientCompanyDto,
  UpdateClientCompanyDto,
  QueryClientCompanyDto,
  ClientCompanyListResponse,
} from '../types/client-company';

export const clientCompanyApi = {
  // Get all client companies with pagination and filters
  getAll: async (query: QueryClientCompanyDto = {}): Promise<ClientCompanyListResponse> => {
    const response = await api.get('/client-company', { params: query });
    return response.data;
  },

  // Get client company by ID
  getById: async (id: string): Promise<ClientCompany> => {
    const response = await api.get(`/client-company/${id}`);
    return response.data;
  },

  // Create client company
  create: async (data: CreateClientCompanyDto): Promise<ClientCompany> => {
    const response = await api.post('/client-company', data);
    return response.data;
  },

  // Update client company
  update: async (id: string, data: UpdateClientCompanyDto): Promise<ClientCompany> => {
    const response = await api.patch(`/client-company/${id}`, data);
    return response.data;
  },

  // Delete client company
  delete: async (id: string): Promise<void> => {
    await api.del(`/client-company/${id}`);
  },
};

