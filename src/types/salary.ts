export interface SalaryGroup {
  clientCompanyId: string;
  designation: string;
  designationAmount: string;
  days: number;
  pTax: boolean;
  medical: boolean;
  dailyRate?: number;
  calculatedSalary?: number;
  daysPresent?: number[];
  extraDuties?: number;
  extraDutiesDays?: number[];
}

import { Biodata } from './biodata';

export interface Salary {
  id: string;
  biodataId: string;
  month: string;
  year?: number;
  groups: SalaryGroup[];
  mess?: number;
  advance?: number[];
  pf?: number;
  esic?: number;
  daysInMonth?: number;
  totalSalary?: number;
  medicalDeduction?: number;
  netSalary?: number;
  uniform?: number;
  ptaxTotal?: number;
  area?: string;
  biodata?: Biodata;
  previousMonths?: Array<{ month: string; netSalary: number }>;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface CreateSalaryDto {
  biodataId: string;
  month: string;
  year?: number;
  groups: SalaryGroup[];
  mess?: number;
  advance?: number[];
  pf?: number;
  esic?: number;
  daysInMonth?: number;
  totalSalary?: number;
  medicalDeduction?: number;
  netSalary?: number;
  uniform?: number;
  ptaxTotal?: number;
}

export interface UpdateSalaryDto extends Partial<CreateSalaryDto> {}

export interface SalaryListResponse {
  data: Salary[];
  total: number;
}

export interface QuerySalaryDto {
  page?: number;
  limit?: number;
  biodataId?: string;
  month?: string;
  year?: number;
  area?: string;
  clientCompanyId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

