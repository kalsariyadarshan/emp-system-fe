import { api } from '../config/axios.config';
import type { User, UpdateUserDto } from '../types/user';

export interface QueryUserDto {
  page?: number;
  limit?: number;
  search?: string;
  filters?: string; // JSON string for filters
  sort?: string; // JSON string for sort array
}

export interface UserListResponse {
  data: User[];
  hasNextPage: boolean;
}

export const userApi = {
  // Get all users with pagination and filters
  getAll: async (query: QueryUserDto = {}): Promise<UserListResponse> => {
    const response = await api.get('/users', { params: query });
    return response.data;
  },

  // Get user by ID
  getById: async (id: string): Promise<User> => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },

  // Update user
  update: async (id: string, data: UpdateUserDto): Promise<User> => {
    const response = await api.patch(`/users/${id}`, data);
    return response.data;
  },

  // Approve user
  approve: async (id: string): Promise<User> => {
    const response = await api.patch(`/users/${id}`, { approve: true });
    return response.data;
  },

  // Reject user (set approve to false)
  reject: async (id: string): Promise<User> => {
    const response = await api.patch(`/users/${id}`, { approve: false });
    return response.data;
  },

  // Delete user
  delete: async (id: string): Promise<void> => {
    await api.del(`/users/${id}`);
  },
};
