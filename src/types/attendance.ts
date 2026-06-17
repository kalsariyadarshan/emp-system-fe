import { Biodata } from "./biodata";

export interface AttendanceGroup {
  clientCompanyId: string;
  designation: string;
  designationAmount: string;
  days: number;
  nightDays?: number;
  extraDuties?: number;
  nightExtraDuties?: number;
  daysPresent?: number[];
  nightDaysPresent?: number[];
  extraDutiesDays?: number[];
  nightExtraDutiesDays?: number[];
}

export interface Attendance {
  id: string;
  biodataId: string;
  month: string;
  year: number;
  groups: AttendanceGroup[];
  totalDays?: number;
  totalExtraDuties?: number;
  area?: string;
  biodata?: Biodata;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAttendanceDto {
  biodataId: string;
  month: string;
  year: number;
  groups: AttendanceGroup[];
  totalDays?: number;
  totalExtraDuties?: number;
}

export interface UpdateAttendanceDto extends Partial<CreateAttendanceDto> {}

export interface AttendanceListResponse {
  data: Attendance[];
  total: number;
}

export interface QueryAttendanceDto {
  page?: number;
  limit?: number;
  biodataId?: string;
  month?: string;
  year?: number;
  area?: string;
  clientCompanyId?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
