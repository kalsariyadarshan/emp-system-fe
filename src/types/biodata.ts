export interface Biodata {
  id: string;
  name: string;
  fathersName: string;
  mothersName: string;
  nomineeRelation?: string;
  dateOfBirth: string;
  permanentAddress: string;
  localAddress: string;
  area: string;
  height: string;
  weight: string;
  education: string;
  unitDeployedAt: string;
  deployedDate: string;
  post: string;
  aadharNumber: string;
  mobileNumber: string;
  referencePersonName: string;
  employeeId?: string;
  photo?: string;
  aadharCardFront?: string;
  aadharCardBack?: string;
  gramSarpanchName?: string;
  gramSarpanchPhone?: string;
  bankingDetails?: string;
  bankName?: string;
  accountNo?: string;
  accountHolderName?: string;
  method?: "DCR" | "NEFT";
  ifscCode?: string;
  bankAddress?: string;
  uan?: string;
  pf?: string;
  esic?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface CreateBiodataDto {
  name: string;
  fathersName: string;
  mothersName: string;
  nomineeRelation?: string;
  dateOfBirth: string;
  permanentAddress: string;
  localAddress: string;
  area: string;
  height: string;
  weight: string;
  education: string;
  unitDeployedAt: string;
  deployedDate: string;
  post: string;
  aadharNumber: string;
  mobileNumber: string;
  referencePersonName: string;
  employeeId?: string;
  photo?: string;
  aadharCardFront?: string;
  aadharCardBack?: string;
  gramSarpanchName?: string;
  gramSarpanchPhone?: string;
  bankingDetails?: string;
  bankName?: string;
  accountNo?: string;
  accountHolderName?: string;
  method?: "DCR" | "NEFT";
  ifscCode?: string;
  bankAddress?: string;
  uan?: string;
  pf?: string;
  esic?: string;
}

export interface UpdateBiodataDto extends Partial<CreateBiodataDto> {}

export interface BiodataListResponse {
  data: Biodata[];
  total: number;
}

export interface QueryBiodataDto {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  area?: string;
}
