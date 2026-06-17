export interface GstBillingDesignationDetail {
  designation: string;
  ratePerHead: number;
}

export interface GstBillingClientCompany {
  id: string | number;
  companyName: string;
  billName: string;
  gstNo?: string;
  contactPerson?: string;
  mobileNo?: string;
  phoneNo?: string;
  email?: string;
  isActive: boolean;
  isServiceCharge: boolean;
  serviceCharges: number;
  isPf: boolean;
  pfCharges?: number;
  isEsic: boolean;
  esicCharges?: number;
  designationDetails: GstBillingDesignationDetail[];
  remark?: string;
  address?: string;
  city: string;
  area: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  deletedAt?: string | Date;
}

export interface CreateGstBillingClientCompanyDto {
  companyName: string;
  billName: string;
  gstNo?: string;
  contactPerson?: string;
  mobileNo?: string;
  phoneNo?: string;
  email?: string;
  isActive?: boolean;
  isServiceCharge?: boolean;
  serviceCharges?: number;
  isPf?: boolean;
  pfCharges?: number;
  isEsic?: boolean;
  esicCharges?: number;
  designationDetails?: GstBillingDesignationDetail[];
  remark?: string;
  address?: string;
  city: string;
  area: string;
}

export interface UpdateGstBillingClientCompanyDto
  extends Partial<CreateGstBillingClientCompanyDto> {}

export interface QueryGstBillingClientCompanyDto {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  billingType?: 'gst' | 'without_gst';
}

export interface GstBillingClientCompanyListResponse {
  data: GstBillingClientCompany[];
  total: number;
}
