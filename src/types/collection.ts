export interface CollectionItem {
  billingId: string;
  receivedPayment?: number;
  paymentDate?: string;
  paymentMode?: string;
  tdsAmt?: number;
  othersDed?: number;
  bankName?: string;
  isPaid?: boolean;
}

export interface Collection {
  id: string | number;
  month: string;
  year: string;
  items: CollectionItem[];
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface CreateCollectionDto {
  month: string;
  year: string;
  items: CollectionItem[];
}

export interface UpdateCollectionDto extends Partial<CreateCollectionDto> {}
