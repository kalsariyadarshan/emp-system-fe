import { api } from "../config/axios.config";
import type {
  ClientCompanyAttendance,
  ClientCompanyAttendanceListResponse,
  CreateClientCompanyAttendanceDto,
  QueryClientCompanyAttendanceDto,
  UpdateClientCompanyAttendanceDto,
} from "../types/client-company-attendance";

export const clientCompanyAttendanceApi = {
  getAll: async (
    query: QueryClientCompanyAttendanceDto = {},
  ): Promise<ClientCompanyAttendanceListResponse> => {
    const response = await api.get("/client-company-attendance", { params: query });
    return response.data;
  },

  getById: async (id: string): Promise<ClientCompanyAttendance> => {
    const response = await api.get(`/client-company-attendance/${id}`);
    return response.data;
  },

  create: async (
    payload: CreateClientCompanyAttendanceDto,
  ): Promise<ClientCompanyAttendance> => {
    const response = await api.post("/client-company-attendance", payload);
    return response.data;
  },

  update: async (
    id: string,
    payload: UpdateClientCompanyAttendanceDto,
  ): Promise<ClientCompanyAttendance> => {
    const response = await api.patch(`/client-company-attendance/${id}`, payload);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.del(`/client-company-attendance/${id}`);
  },
};
