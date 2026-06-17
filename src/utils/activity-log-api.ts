import { api } from "../config/axios.config";

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  action: string;
  details?: any;
  clientCompanyId?: string;
  employee?: any;
  createdAt: string;
}

export interface ActivityLogResponse {
  data: ActivityLog[];
  total: number;
}

export interface ActivityLogQuery {
  page?: number;
  limit?: number;
  search?: string;
  clientCompanyId?: string;
  sortBy?: string;
  sortOrder?: string;
}

export const activityLogApi = {
  getAll: async (params: ActivityLogQuery): Promise<ActivityLogResponse> => {
    const response = await api.get("/activity-log", { params });
    return response.data;
  },
  deleteByDate: async (month: number, year: number): Promise<{ deletedCount: number }> => {
    const response = await api.del(`/activity-log/cleanup`, {
      params: { month, year },
    });
    return response.data;
  },
};
