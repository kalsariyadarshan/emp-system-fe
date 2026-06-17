import type { Biodata } from "./biodata";

export interface ClientCompanyAttendanceGroup {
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

export interface ClientCompanyAttendance {
  id: string;
  biodataId: string;
  month: string;
  year: number;
  groups: ClientCompanyAttendanceGroup[];
  totalDays?: number;
  totalExtraDuties?: number;
  biodata?: Biodata;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateClientCompanyAttendanceDto {
  biodataId: string;
  month: string;
  year: number;
  groups: ClientCompanyAttendanceGroup[];
  totalDays?: number;
  totalExtraDuties?: number;
}

export interface UpdateClientCompanyAttendanceDto
  extends Partial<CreateClientCompanyAttendanceDto> {}

export interface ClientCompanyAttendanceListResponse {
  data: ClientCompanyAttendance[];
  total: number;
}

export interface QueryClientCompanyAttendanceDto {
  page?: number;
  limit?: number;
  biodataId?: string;
  month?: string;
  year?: number;
  clientCompanyId?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
