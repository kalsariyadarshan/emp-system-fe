import { api } from '../config/axios.config';
import type {
  Salary,
  CreateSalaryDto,
  UpdateSalaryDto,
  QuerySalaryDto,
  SalaryListResponse,
} from '../types/salary';

export const salaryApi = {
  // Get all salary records with pagination and filters
  getAll: async (query: QuerySalaryDto = {}): Promise<SalaryListResponse> => {
    const response = await api.get('/salary', { params: query });
    return response.data;
  },

  // Get salary by ID
  getById: async (id: string): Promise<Salary> => {
    const response = await api.get(`/salary/${id}`);
    return response.data;
  },

  // Create salary record
  create: async (data: CreateSalaryDto): Promise<Salary> => {
    const response = await api.post('/salary', data);
    return response.data;
  },

  // Update salary record
  update: async (id: string, data: UpdateSalaryDto): Promise<Salary> => {
    const response = await api.patch(`/salary/${id}`, data);
    return response.data;
  },

  // Delete salary record
  delete: async (id: string): Promise<void> => {
    await api.del(`/salary/${id}`);
  },

  // Delete all salary records for a specific year
  deleteByYear: async (year: number): Promise<{ deletedCount: number }> => {
    const response = await api.del(`/salary/bulk/year/${year}`);
    return response.data;
  },

  // Delete all salary records for a specific month and year
  deleteByMonthAndYear: async (
    month: string,
    year: number,
  ): Promise<{ deletedCount: number }> => {
    const response = await api.del(`/salary/bulk/month-year/${month}/${year}`);
    return response.data;
  },
};

