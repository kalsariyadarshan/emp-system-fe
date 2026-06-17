export interface Role {
  id: number | string;
  name?: string;
}

export interface Status {
  id: number | string;
  name?: string;
}

export interface FileType {
  id: string;
  path: string;
  name?: string;
  mimetype?: string;
}

export interface UserClientCompanySelection {
  clientCompany: {
    id: string | number;
    clientCompanyName?: string;
    enableCustomDateRange?: boolean;
    previousMonthDay?: number;
    currentMonthDay?: number;
    attendanceSelectionType?: "month" | "days";
  };
}

export interface User {
  id: number | string;
  email: string | null;
  phone?: string | null;
  provider: string;
  socialId?: string | null;
  firstName: string | null;
  lastName: string | null;
  photo?: FileType | null;
  role?: Role | null;
  status?: Status;
  approve?: boolean;
  area?: string | null;
  companyRole?: string;
  clientCompanies?: UserClientCompanySelection[];
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

export interface CreateUserDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface UpdateUserDto {
  email?: string;
  firstName?: string;
  lastName?: string;
  photo?: FileType;
  oldPassword?: string;
  password?: string;
  area?: string | null;
  companyRole?: string;
  clientCompanies?: UserClientCompanySelection[];
}
