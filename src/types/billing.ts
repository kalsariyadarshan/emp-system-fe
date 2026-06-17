export interface BillingItem {
  designation: string;
  ratePerHead: number;
  noOfPersonnel: number;
  days: number;
  amount: number;
}

export interface Billing {
  id: string | number;
  companyName: string;
  billingType?: 'gst' | 'without_gst';
  month: string;
  monthDays: number;
  items: BillingItem[];
  billDate: string;
  billNo?: string;
  subTotal: number;
  servicePenalty: number;
  shortDutiesAmount: number;
  extraDutiesAmount: number;
  transportCharges: number;
  roomRent: number;
  isPf?: boolean;
  pfPercent?: number;
  pfAmount: number;
  isEsic?: boolean;
  esicPercent?: number;
  esicAmount: number;
  isServiceCharge?: boolean;
  serviceChargePercent?: number;
  serviceChargeAmount: number;
  isSgst?: boolean;
  sgstPercent?: number;
  sgstAmount: number;
  isCgst?: boolean;
  cgstPercent?: number;
  cgstAmount: number;
  isIgst?: boolean;
  igstPercent?: number;
  igstAmount: number;
  totalAmount: number;
  remark?: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  deletedAt?: string | Date;
}

export interface CreateBillingDto {
  companyName: string;
  billingType?: 'gst' | 'without_gst';
  month: string;
  monthDays: number;
  items: BillingItem[];
  billDate: string;
  billNo?: string;
  servicePenalty?: number;
  shortDutiesAmount?: number;
  extraDutiesAmount?: number;
  transportCharges?: number;
  roomRent?: number;
  isPf?: boolean;
  pfPercent?: number;
  isEsic?: boolean;
  esicPercent?: number;
  esicAmount?: number;
  isServiceCharge?: boolean;
  serviceChargePercent?: number;
  isSgst?: boolean;
  sgstPercent?: number;
  sgstAmount?: number;
  isCgst?: boolean;
  cgstPercent?: number;
  cgstAmount?: number;
  isIgst?: boolean;
  igstPercent?: number;
  remark?: string;
}

export interface UpdateBillingDto extends Partial<CreateBillingDto> {}

export interface QueryBillingDto {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface BillingListResponse {
  data: Billing[];
  total: number;
}
