export interface Designation {
  designation: string;
  basicPay: string;
}

export interface ClientCompany {
  id: string | number;
  clientCompanyName: string;
  pTax: boolean;
  medical: boolean;
  designations: Designation[];
  attendanceSelectionType?: "month" | "days";
  enableCustomDateRange?: boolean;
  previousMonthDay?: number;
  currentMonthDay?: number;
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt?: Date | string;
}

export interface CreateClientCompanyDto {
  clientCompanyName: string;
  pTax?: boolean;
  medical?: boolean;
  designations: Designation[];
  attendanceSelectionType?: "month" | "days";
  enableCustomDateRange?: boolean;
  previousMonthDay?: number;
  currentMonthDay?: number;
}

export interface UpdateClientCompanyDto extends Partial<CreateClientCompanyDto> {}

export interface QueryClientCompanyDto {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ClientCompanyListResponse {
  data: ClientCompany[];
  total: number;
}
