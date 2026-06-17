import { api } from "../config/axios.config";
import type {
  Attendance,
  AttendanceListResponse,
  CreateAttendanceDto,
  QueryAttendanceDto,
  UpdateAttendanceDto,
} from "../types/attendance";

export const attendanceApi = {
  getAll: async (
    query: QueryAttendanceDto = {},
  ): Promise<AttendanceListResponse> => {
    const response = await api.get("/attendance", { params: query });
    return response.data;
  },

  getById: async (id: string): Promise<Attendance> => {
    const response = await api.get(`/attendance/${id}`);
    return response.data;
  },

  create: async (data: CreateAttendanceDto): Promise<Attendance> => {
    const response = await api.post("/attendance", data);
    return response.data;
  },

  update: async (
    id: string,
    data: UpdateAttendanceDto,
  ): Promise<Attendance> => {
    const response = await api.patch(`/attendance/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.del(`/attendance/${id}`);
  },
};
