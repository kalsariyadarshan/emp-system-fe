export interface Gunman {
  id: string;
  name: string;
  fathersName: string;
  mothersName: string;
  nomineeRelation?: string;
  dateOfBirth: Date;
  permanentAddress: string;
  gunLicenseNo?: string;
  dateOfIssue?: Date;
  armDescriptions?: string;
  areaOfValidityOfLicense?: string;
  licenseIssuingAuthority?: string;
  licenseValidUpto?: Date;
  localAddress: string;
  area: string;
  height: string;
  weight: string;
  education: string;
  unitDeployedAt: string;
  deployedDate: Date;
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
  gunmanLicense?: string;
  renewalDate?: string;
  dateFromWhichDeployed?: Date;
  uan?: string;
  pf?: string;
  esic?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

export interface CreateGunmanDto {
  name: string;
  fathersName: string;
  mothersName: string;
  nomineeRelation?: string;
  dateOfBirth: string;
  permanentAddress: string;
  gunLicenseNo?: string;
  dateOfIssue?: string;
  armDescriptions?: string;
  areaOfValidityOfLicense?: string;
  licenseIssuingAuthority?: string;
  licenseValidUpto?: string;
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
  gunmanLicense?: string;
  renewalDate?: string;
  dateFromWhichDeployed?: string;
  uan?: string;
  pf?: string;
  esic?: string;
}

export interface UpdateGunmanDto extends Partial<CreateGunmanDto> {}

export interface QueryGunmanDto {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  area?: string;
}

export interface GunmanResponse {
  data: Gunman[];
  total: number;
}
