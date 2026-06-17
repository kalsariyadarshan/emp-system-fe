export interface Company {
  id: string;
  name: string;
  address: string;
  phone1: string;
  phone2?: string;
  website?: string;
  email?: string;
  companyAccountNumber?: string;
  bankName?: string;
  ifscCode?: string;
  bankBranch?: string;
  panNo?: string;
  gstNo?: string;
  subtitle?: string;
  pfCode?: string;
  esicCode?: string;
  logo?: string;
  areaList: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface CreateCompanyDto {
  name: string;
  address: string;
  phone1: string;
  phone2?: string;
  website?: string;
  email?: string;
  companyAccountNumber?: string;
  bankName?: string;
  ifscCode?: string;
  bankBranch?: string;
  panNo?: string;
  gstNo?: string;
  subtitle?: string;
  pfCode?: string;
  esicCode?: string;
  logo?: string;
  areaList?: string[];
}

export interface UpdateCompanyDto extends Partial<CreateCompanyDto> {}
