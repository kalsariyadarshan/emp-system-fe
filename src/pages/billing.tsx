import React, { useEffect, useMemo, useState } from 'react';
import { Edit, Plus, Trash2, X } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { ProtectedRoute } from '../components/AuthGuard';
import Header from '../components/Header';
import { useAuth } from '../context/auth-context';
import { billingApi } from '../utils/billing-api';
import { companyApi } from '../utils/company-api';
import { gstBillingClientCompanyApi } from '../utils/gst-billing-client-company-api';
import type { Billing, BillingItem, CreateBillingDto } from '../types/billing';
import type { Company } from '../types/company';
import type { GstBillingClientCompany } from '../types/gst-billing-client-company';

const monthOptions = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const today = new Date().toISOString().slice(0, 10);

const roundAmount = (value: number) => Number(value.toFixed(2));

const getMonthDays = (month: string) => {
  const monthIndex = monthOptions.indexOf(month);
  if (monthIndex < 0) return 0;
  return new Date(new Date().getFullYear(), monthIndex + 1, 0).getDate();
};

const getDefaultItemDays = (monthDays: number, personnel: string | number) => {
  const noOfPersonnel = Number(personnel);
  if (Number.isNaN(noOfPersonnel)) return '';
  return String(monthDays * noOfPersonnel);
};

const defaultFormData: CreateBillingDto = {
  companyName: '',
  billingType: 'gst',
  month: monthOptions[new Date().getMonth()] || 'January',
  monthDays: getMonthDays(monthOptions[new Date().getMonth()] || 'January'),
  items: [],
  billDate: today,
  billNo: '',
  servicePenalty: 0,
  shortDutiesAmount: 0,
  extraDutiesAmount: 0,
  transportCharges: 0,
  roomRent: 0,
  isPf: false,
  pfPercent: 12,
  isEsic: false,
  esicPercent: 3.25,
  esicAmount: 0,
  isServiceCharge: false,
  serviceChargePercent: 0,
  isSgst: false,
  sgstPercent: 9,
  sgstAmount: 0,
  isCgst: false,
  cgstPercent: 9,
  cgstAmount: 0,
  isIgst: false,
  igstPercent: 18,
  remark: '',
};

const emptyItemForm = {
  designation: '',
  ratePerHead: '',
  noOfPersonnel: '',
  days: '',
};

type AmountFieldKey =
  | 'servicePenalty'
  | 'shortDutiesAmount'
  | 'extraDutiesAmount'
  | 'transportCharges'
  | 'esicAmount'
  | 'sgstAmount'
  | 'cgstAmount'
  | 'roomRent';

const gstAmountFields: Array<{ label: string; key: AmountFieldKey }> = [
  { label: 'Service Penalty', key: 'servicePenalty' },
  { label: 'Short Duties Amount', key: 'shortDutiesAmount' },
  { label: 'Extra Duties Amount', key: 'extraDutiesAmount' },
  { label: 'Transport Charges', key: 'transportCharges' },
  { label: 'Room Rent', key: 'roomRent' },
];

const withoutGstAmountFields: Array<{ label: string; key: AmountFieldKey }> = [
  { label: 'Service Penalty', key: 'servicePenalty' },
  { label: 'ESIC Charges', key: 'esicAmount' },
  { label: 'Room Rent', key: 'roomRent' },
  { label: 'Transport Charges', key: 'transportCharges' },
];

const numberWordsUnderTwenty = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const numberWordsTens = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

const twoDigitWords = (value: number): string => {
  if (value < 20) return numberWordsUnderTwenty[value] || '';
  const ten = Math.floor(value / 10);
  const unit = value % 10;
  return `${numberWordsTens[ten]} ${numberWordsUnderTwenty[unit] || ''}`.trim();
};

const numberToWords = (value: number): string => {
  const amount = Math.round(value);
  if (amount === 0) return 'Zero Only';

  const parts: string[] = [];
  const crore = Math.floor(amount / 10000000);
  const lakh = Math.floor((amount % 10000000) / 100000);
  const thousand = Math.floor((amount % 100000) / 1000);
  const hundred = Math.floor((amount % 1000) / 100);
  const rest = amount % 100;

  if (crore) parts.push(`${numberToWords(crore).replace(' Only', '')} Crore`);
  if (lakh) parts.push(`${twoDigitWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitWords(thousand)} Thousand`);
  if (hundred) parts.push(`${numberWordsUnderTwenty[hundred]} Hundred`);
  if (rest) parts.push(twoDigitWords(rest));

  return `${parts.join(' ')} Only`;
};

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB');
};

const getBillMonthText = (billing: Billing) => {
  const date = new Date(billing.billDate);
  const year = Number.isNaN(date.getTime()) ? new Date().getFullYear() : date.getFullYear();
  return `${billing.month}-${year}`;
};

const drawCell = (
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  height: number,
  text = '',
  options: {
    align?: 'left' | 'center' | 'right';
    bold?: boolean;
    fillColor?: [number, number, number];
    fontSize?: number;
    valign?: 'top' | 'middle';
  } = {},
) => {
  const align = options.align || 'left';
  const valign = options.valign || 'middle';
  if (options.fillColor) {
    doc.setFillColor(...options.fillColor);
    doc.rect(x, y, width, height, 'FD');
  } else {
    doc.rect(x, y, width, height);
  }
  doc.setFont('helvetica', options.bold ? 'bold' : 'normal');
  doc.setFontSize(options.fontSize || 10);
  const textX =
    align === 'right' ? x + width - 2 : align === 'center' ? x + width / 2 : x + 2;
  const textY = valign === 'top' ? y + 1.2 : y + height / 2 - 0.6;
  const lines = doc.splitTextToSize(text, width - 4) as string[];
  doc.text(lines, textX, textY, {
    align,
    baseline: valign === 'middle' ? 'middle' : 'top',
  });
};

const savePdf = (doc: jsPDF, filename: string) => {
  const pdfBlob = doc.output('blob');
  const url = URL.createObjectURL(pdfBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const loadImageDataUrl = async (src: string): Promise<string | null> => {
  try {
    const response = await fetch(src);
    if (!response.ok) return null;
    const blob = await response.blob();

    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

export default function BillingPage() {
  const { user, isAuthenticated } = useAuth();
  const [records, setRecords] = useState<Billing[]>([]);
  const [clientCompanies, setClientCompanies] = useState<GstBillingClientCompany[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<Billing | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [companyInfo, setCompanyInfo] = useState<Company | null>(null);
  const [formData, setFormData] = useState<CreateBillingDto>(defaultFormData);
  const [itemForm, setItemForm] = useState(emptyItemForm);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);

  const limit = 10;
  const isAdmin = user?.role?.id === '1';
  const isAssistant = user?.companyRole === 'assistant';

  const selectedCompany = useMemo(
    () =>
      clientCompanies.find((company) => company.companyName === formData.companyName),
    [clientCompanies, formData.companyName],
  );

  const isSelectedCompanyGst = Boolean(selectedCompany?.gstNo?.trim());
  const isCompanyRemarked = Boolean(selectedCompany?.remark?.trim());

  // Auto-fill or clear remark when company changes (for new bills only)
  useEffect(() => {
    if (!selectedRecord) {
      setFormData((prev) => ({
        ...prev,
        remark: selectedCompany?.remark || ''
      }));
    }
  }, [selectedCompany, selectedRecord]);

  const totals = useMemo(() => {
    const subTotal = roundAmount(
      formData.items.reduce((total, item) => total + item.amount, 0),
    );
    const servicePenalty = Number(formData.servicePenalty || 0);
    const transportCharges = Number(formData.transportCharges || 0);
    let pfAmount = 0;
    let esicAmount = 0;
    let serviceChargeAmount = 0;
    let sgstAmount = Number(formData.sgstAmount || 0);
    let cgstAmount = Number(formData.cgstAmount || 0);
    let igstAmount = 0;
    let totalAmount = 0;

    if (isSelectedCompanyGst) {
      const shortDutiesAmount = Number(formData.shortDutiesAmount || 0);
      const extraDutiesAmount = Number(formData.extraDutiesAmount || 0);
      pfAmount = formData.isPf
        ? roundAmount((subTotal * Number(formData.pfPercent || 0)) / 100)
        : 0;
      esicAmount = formData.isEsic
        ? roundAmount((subTotal * Number(formData.esicPercent || 0)) / 100)
        : 0;
      serviceChargeAmount = formData.isServiceCharge
        ? roundAmount(
          (subTotal * Number(formData.serviceChargePercent || 0)) / 100,
        )
        : 0;
      const roomRent = Number(formData.roomRent || 0);
      const taxableAmount = roundAmount(
        subTotal -
        servicePenalty -
        shortDutiesAmount +
        extraDutiesAmount +
        transportCharges +
        roomRent +
        pfAmount +
        esicAmount +
        serviceChargeAmount,
      );
      sgstAmount = formData.isSgst
        ? roundAmount((taxableAmount * Number(formData.sgstPercent || 0)) / 100)
        : 0;
      cgstAmount = formData.isCgst
        ? roundAmount((taxableAmount * Number(formData.cgstPercent || 0)) / 100)
        : 0;
      igstAmount = formData.isIgst
        ? roundAmount((taxableAmount * Number(formData.igstPercent || 0)) / 100)
        : 0;
      totalAmount = roundAmount(
        taxableAmount + sgstAmount + cgstAmount + igstAmount,
      );
    } else {
      esicAmount = Number(formData.esicAmount || 0);
      const roomRent = Number(formData.roomRent || 0);
      serviceChargeAmount = formData.isServiceCharge
        ? roundAmount(
          (subTotal * Number(formData.serviceChargePercent || 0)) / 100,
        )
        : 0;
      totalAmount = roundAmount(
        subTotal -
        servicePenalty +
        esicAmount +
        serviceChargeAmount +
        roomRent +
        transportCharges,
      );
    }

    return {
      subTotal,
      pfAmount,
      esicAmount,
      serviceChargeAmount,
      sgstAmount,
      cgstAmount,
      igstAmount,
      totalAmount,
    };
  }, [formData, isSelectedCompanyGst]);

  const fetchRecords = async (page = 1, search = '') => {
    try {
      setLoading(true);
      setError(null);
      const [billingRecords, companies, ownCompany] = await Promise.all([
        billingApi.getAll({
          page,
          limit,
          search: search || undefined,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        }),
        gstBillingClientCompanyApi.getAll({
          page: 1,
          limit: 500,
          sortBy: 'companyName',
          sortOrder: 'asc',
        }),
        companyApi.get(),
      ]);
      setRecords(billingRecords.data);
      setTotalRecords(billingRecords.total);
      setClientCompanies(companies.data.filter((company: GstBillingClientCompany) => company.isActive));
      setCompanyInfo(ownCompany);
      setCurrentPage(page);
    } catch (err) {
      setError('Failed to fetch billing records');
      console.error('fetch data error', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const resetForm = () => {
    setFormData({
      ...defaultFormData,
      monthDays: getMonthDays(defaultFormData.month),
      billDate: today,
    });
    setItemForm(emptyItemForm);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRecords(1, searchTerm);
  };

  const handleAdd = () => {
    setSelectedRecord(null);
    resetForm();
    setError(null);
    setShowModal(true);
  };

  const handleEdit = (record: Billing) => {
    setSelectedRecord(record);
    setFormData({
      companyName: record.companyName,
      billingType: record.billingType || 'gst',
      month: record.month,
      monthDays: record.monthDays,
      items: record.items,
      billDate: record.billDate.slice(0, 10),
      billNo: record.billNo,
      remark: record.remark || '',
      servicePenalty: record.servicePenalty,
      shortDutiesAmount: record.shortDutiesAmount,
      extraDutiesAmount: record.extraDutiesAmount,
      transportCharges: record.transportCharges,
      roomRent: record.roomRent || 0,
      isPf: Boolean(record.isPf),
      pfPercent: record.pfPercent ?? 12,
      isEsic: Boolean(record.isEsic),
      esicPercent: record.esicPercent ?? 3.25,
      esicAmount: record.esicAmount,
      isServiceCharge: Boolean(record.isServiceCharge),
      serviceChargePercent: record.serviceChargePercent ?? 0,
      isSgst: Boolean(record.isSgst),
      sgstPercent: record.sgstPercent ?? 9,
      sgstAmount: record.sgstAmount,
      isCgst: Boolean(record.isCgst),
      cgstPercent: record.cgstPercent ?? 9,
      cgstAmount: record.cgstAmount,
      isIgst: Boolean(record.isIgst),
      igstPercent: record.igstPercent ?? 18,
    });
    setItemForm(emptyItemForm);
    setEditingItemIndex(null);
    setError(null);
    setShowModal(true);
  };

  const addBillingItem = () => {
    const ratePerHead = Number(itemForm.ratePerHead);
    const noOfPersonnel = Number(itemForm.noOfPersonnel);
    const days = Number(
      itemForm.days || getDefaultItemDays(formData.monthDays, noOfPersonnel),
    );
    if (
      !itemForm.designation ||
      Number.isNaN(ratePerHead) ||
      Number.isNaN(noOfPersonnel) ||
      Number.isNaN(days)
    ) {
      return;
    }

    const nextItem: BillingItem = {
      designation: itemForm.designation,
      ratePerHead,
      noOfPersonnel,
      days,
      amount: roundAmount((ratePerHead / (formData.monthDays || 1)) * days),
    };
    setFormData((prev) => {
      if (editingItemIndex !== null) {
        const newItems = [...prev.items];
        newItems[editingItemIndex] = nextItem;
        return { ...prev, items: newItems };
      }
      return { ...prev, items: [...prev.items, nextItem] };
    });
    setItemForm(emptyItemForm);
    setEditingItemIndex(null);
  };

  const handleEditItem = (index: number) => {
    const item = formData.items[index];
    if (item) {
      setItemForm({
        designation: item.designation,
        ratePerHead: String(item.ratePerHead),
        noOfPersonnel: String(item.noOfPersonnel),
        days: String(item.days),
      });
      setEditingItemIndex(index);
    }
  };

  const removeBillingItem = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.items.length === 0) {
      setError('Add at least one billing item');
      return;
    }
    const submitCompany = clientCompanies.find(
      (company) => company.companyName === formData.companyName,
    );
    const submitCompanyIsGst = Boolean(submitCompany?.gstNo?.trim());
    if (submitCompanyIsGst && !formData.billNo?.trim()) {
      setError('Bill No is required for GST client company');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      const payload: CreateBillingDto = {
        ...formData,
        billingType: submitCompanyIsGst ? 'gst' : 'without_gst',
        billNo: submitCompanyIsGst ? formData.billNo?.trim() : '',
        remark: formData.remark?.trim() || '',
        shortDutiesAmount: submitCompanyIsGst
          ? formData.shortDutiesAmount
          : 0,
        extraDutiesAmount: submitCompanyIsGst
          ? formData.extraDutiesAmount
          : 0,
        roomRent: formData.roomRent,
        isPf: submitCompanyIsGst ? Boolean(formData.isPf) : false,
        pfPercent: submitCompanyIsGst ? formData.pfPercent : 0,
        isEsic: submitCompanyIsGst ? Boolean(formData.isEsic) : false,
        esicPercent: submitCompanyIsGst ? formData.esicPercent : 0,
        esicAmount: submitCompanyIsGst ? undefined : formData.esicAmount,
        isServiceCharge: Boolean(formData.isServiceCharge),
        serviceChargePercent: formData.serviceChargePercent,
        isSgst: submitCompanyIsGst ? Boolean(formData.isSgst) : false,
        sgstAmount: submitCompanyIsGst ? undefined : formData.sgstAmount,
        isCgst: submitCompanyIsGst ? Boolean(formData.isCgst) : false,
        cgstAmount: submitCompanyIsGst ? undefined : formData.cgstAmount,
        isIgst: submitCompanyIsGst ? Boolean(formData.isIgst) : false,
        igstPercent: submitCompanyIsGst ? formData.igstPercent : 0,
      };
      if (selectedRecord) {
        await billingApi.update(selectedRecord.id.toString(), payload);
      } else {
        await billingApi.create(payload);
      }
      await fetchRecords(currentPage, searchTerm);
      setShowModal(false);
      setSelectedRecord(null);
      resetForm();
    } catch (err) {
      setError(
        selectedRecord
          ? 'Failed to update billing record'
          : 'Failed to create billing record',
      );
      console.error('save billing record error', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!selectedRecord) return;
    try {
      setDeletingId(selectedRecord.id.toString());
      await billingApi.delete(selectedRecord.id.toString());
      await fetchRecords(currentPage, searchTerm);
      setShowDeleteConfirm(false);
      setSelectedRecord(null);
    } catch (err) {
      setError('Failed to delete billing record');
      console.error('delete billing record error', err);
    } finally {
      setDeletingId(null);
    }
  };

  const buildBillingPdf = async (
    billing: Billing,
    clientCompany: GstBillingClientCompany,
  ) => {
    const isGstBill = billing.billingType === 'gst';
    const serviceChargePercent =
      billing.serviceChargePercent ?? clientCompany.serviceCharges ?? 0;
    const sgstPercent = billing.sgstPercent ?? 9;
    const cgstPercent = billing.cgstPercent ?? 9;
    const igstPercent = billing.igstPercent ?? 18;
    const headerDataUrl = await loadImageDataUrl('/pdf-header.png');
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const left = 7;
    const right = pageWidth - 7;
    const tableWidth = right - left;
    const amount = (value: number | undefined) => Number(Math.round(Number(value || 0))).toFixed(2);
    const line = 0.32;
    const address = [
      clientCompany.address
    ]
      .filter(Boolean)
      .join(', ');

    doc.setLineWidth(line);
    doc.setDrawColor(20, 20, 20);
    doc.setTextColor(0, 0, 0);

    let y = isGstBill ? 43 : 8;

    if (isGstBill) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('TAX INVOICE', pageWidth / 2, 8, { align: 'center' });
    }

    if (isGstBill && headerDataUrl) {
      try {
        const imgProps = doc.getImageProperties(headerDataUrl);
        const xMargin = 5;
        const topMargin = 9.5;
        const targetWidth = pageWidth - xMargin * 2;
        const targetHeight = (imgProps.height * targetWidth) / imgProps.width;
        doc.addImage(headerDataUrl, 'PNG', xMargin, topMargin, targetWidth, targetHeight);
        y = topMargin + targetHeight + 2; // Position next element below image with 2mm gap
      } catch (e) {
        console.error('Header image properties error', e);
      }
    }
    // Original / Duplicate
    drawCell(doc, left, y, tableWidth, 6, 'Original / Duplicate', {
      align: 'right',
      bold: true,
      fontSize: 7,
    });
    y += 6;

    // Table columns — defined here so header split aligns with table divider
    const columns = isGstBill ? [14, 65, 30, 29, 27, 31] : [14, 62, 30, 31, 27, 32];
    // splitX = sum of first 4 columns → aligns header divider with table's Days column start
    const headerSplitX = columns.slice(0, 4).reduce((a, b) => a + b, 0);

    if (isGstBill) {
      // GST Billing Box
      const rowHeight = 9;
      drawCell(doc, left, y, headerSplitX, rowHeight, `${clientCompany.companyName}`, {
        bold: true,
        fontSize: 12,
      });
      drawCell(doc, left + headerSplitX, y, tableWidth - headerSplitX, rowHeight, `Bill No.: ${billing.billNo || ''}`, {
        bold: true,
        fontSize: 12,
      });
      y += rowHeight;

      const addressLinesGst = doc.splitTextToSize(address, headerSplitX - 4);
      const addrHeight = Math.max(12, addressLinesGst.length * 4.5 + 4);

      drawCell(doc, left, y, headerSplitX, addrHeight, address, { bold: true, fontSize: 11, valign: 'top' });
      drawCell(doc, left + headerSplitX, y, tableWidth - headerSplitX, addrHeight, `Date: ${formatDate(billing.billDate)}`, {
        bold: true,
        fontSize: 12,
      });
      y += addrHeight;

      const bottomHeight = 11;
      drawCell(doc, left, y, headerSplitX, bottomHeight, `GSTIN NO. ${clientCompany.gstNo || ''}`, {
        bold: true,
        fontSize: 12,
      });
      drawCell(
        doc,
        left + headerSplitX,
        y,
        tableWidth - headerSplitX,
        bottomHeight,
        `Bill for the month of ${getBillMonthText(billing)}`,
        { bold: true, fontSize: 11, valign: 'top' },
      );
      y += bottomHeight;
    } else {
      // Non-GST Billing Box
      const rowHeight = 10;
      drawCell(doc, left, y, headerSplitX, rowHeight, `${clientCompany.companyName}`, {
        bold: true,
        fontSize: 12,
      });
      drawCell(doc, left + headerSplitX, y, tableWidth - headerSplitX, rowHeight, `Date: ${formatDate(billing.billDate)}`, {
        bold: true,
        fontSize: 12,
      });
      y += rowHeight;

      const addressLinesNonGst = doc.splitTextToSize(address, headerSplitX - 4);
      const addressRowHeight = Math.max(12, addressLinesNonGst.length * 4.5 + 4);

      drawCell(doc, left, y, headerSplitX, addressRowHeight, address, { bold: true, fontSize: 11, valign: 'top' });
      drawCell(
        doc,
        left + headerSplitX,
        y,
        tableWidth - headerSplitX,
        addressRowHeight,
        `Bill for the month of ${getBillMonthText(billing)}`,
        { bold: true, fontSize: 11, valign: 'top' },
      );
      y += addressRowHeight;
    }

    // Table
    const headers = isGstBill
      ? ['S. No.', 'Particulars', 'Rate Per Head', 'No. of Post', 'Days', 'Amount Rs.']
      : ['S. No.', 'Particulars', 'Rate Per Head', 'No. of Personnel', 'Days', 'Amount Rs.'];
    const tableX = [left];
    columns.slice(0, -1).forEach((width) => {
      tableX.push((tableX[tableX.length - 1] ?? left) + width);
    });
    const columnAt = (index: number) => columns[index] ?? 0;
    const tableAt = (index: number) => tableX[index] ?? left;

    headers.forEach((header, index) => {
      drawCell(doc, tableAt(index), y, columnAt(index), 10, header, {
        align: 'center',
        fillColor: [240, 240, 240], // Light gray header
        fontSize: 9,
        bold: true,
      });
    });
    y += 10;

    billing.items.forEach((item, index) => {
      drawCell(doc, tableAt(0), y, columnAt(0), 10, String(index + 1), { fontSize: 11 });
      drawCell(doc, tableAt(1), y, columnAt(1), 10, item.designation, {
        bold: false,
        fontSize: 11,
      });
      drawCell(doc, tableAt(2), y, columnAt(2), 10, String(item.ratePerHead), {
        align: 'right',
        fontSize: 11,
      });
      drawCell(doc, tableAt(3), y, columnAt(3), 10, String(item.noOfPersonnel), {
        align: 'right',
        fontSize: 11,
      });
      drawCell(doc, tableAt(4), y, columnAt(4), 10, String(item.days), {
        align: 'right',
        fontSize: 11,
      });
      drawCell(doc, tableAt(5), y, columnAt(5), 10, amount(item.amount), {
        align: 'right',
        bold: true,
        fontSize: 11,
      });
      y += 10;
    });

    // Total Calculation Footer
    const totalPersonnel = billing.items.reduce(
      (total, item) => total + Number(item.noOfPersonnel || 0),
      0,
    );
    const totalDays = billing.items.reduce((total, item) => total + Number(item.days || 0), 0);

    const calculationLeftWidth = columnAt(0) + columnAt(1);
    const calculationRightLabelWidth = columnAt(2) + columnAt(3) + columnAt(4);
    const amountWidth = columnAt(5);

    const beforeFooterY = y;

    // Row: Total
    drawCell(doc, tableAt(2), y, columnAt(2), 10, 'Total', { align: 'right', bold: true, fontSize: 11 });
    drawCell(doc, tableAt(3), y, columnAt(3), 10, String(totalPersonnel), { align: 'right', bold: true, fontSize: 11 });
    drawCell(doc, tableAt(4), y, columnAt(4), 10, String(totalDays), { align: 'right', fontSize: 11 });
    drawCell(doc, tableAt(5), y, columnAt(5), 10, amount(billing.subTotal), { align: 'right', bold: true, fontSize: 11 });
    y += 10;

    if (isGstBill) {
      // Dynamic rows for GST (match math and avoid overlaps)
      const renderGstRow = (label: string, value: number, isLess = false) => {
        const h = 9;
        // Only draw middle and right cells to leave space for left boxes
        drawCell(doc, tableAt(2), y, calculationRightLabelWidth, h, `${isLess ? 'Less' : 'Add'} - ${label}`, { fontSize: 10 });
        drawCell(doc, tableAt(5), y, amountWidth, h, amount(isLess ? -value : value), { align: 'right', bold: true, fontSize: 11 });
        y += h;
      };

      // Top section: Extra charges before SAC/Total
      if (billing.servicePenalty > 0) renderGstRow('Service Penalty', billing.servicePenalty, true);
      if (billing.pfAmount > 0) renderGstRow('PF @ 12%', billing.pfAmount);
      if (billing.esicAmount > 0) renderGstRow('ESIC @ 3.25%', billing.esicAmount);
      if (billing.extraDutiesAmount > 0) renderGstRow('Extra Duties', billing.extraDutiesAmount);
      if (billing.shortDutiesAmount > 0) renderGstRow('Short Duties', billing.shortDutiesAmount);
      if (billing.transportCharges > 0) renderGstRow('Transport Charges', billing.transportCharges);
      if (Number(billing.roomRent || 0) > 0) renderGstRow('Room Rent', Number(billing.roomRent));

      // Service Charge Row
      drawCell(doc, tableAt(2), y, calculationRightLabelWidth, 9, `Add - Service Charges @ ${serviceChargePercent}%`, { fontSize: 10 });
      drawCell(doc, tableAt(5), y, amountWidth, 9, amount(billing.serviceChargeAmount), { align: 'right', bold: true, fontSize: 11 });
      y += 9;

      // Note Box on the left (spanning from Total row through extra rows)
      const noteBoxHeight = y - beforeFooterY;
      doc.rect(left, beforeFooterY, calculationLeftWidth, noteBoxHeight);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('NOTE', left + 2, beforeFooterY + 5);
      doc.line(left + 2, beforeFooterY + 6, left + 10, beforeFooterY + 6);
      doc.text('GST will be paid by Service', left + 2, beforeFooterY + 10);
      doc.text('Receiver as per RCM', left + 2, beforeFooterY + 14);

      // SAC CODE Row
      const sacTaxable = Number(billing.subTotal || 0) +
        Number(billing.pfAmount || 0) +
        Number(billing.esicAmount || 0) +
        Number(billing.extraDutiesAmount || 0) +
        Number(billing.shortDutiesAmount || 0) +
        Number(billing.transportCharges || 0) +
        Number(billing.roomRent || 0) +
        Number(billing.serviceChargeAmount || 0) -
        Number(billing.servicePenalty || 0);

      // SAC CODE Row - Align with table columns
      drawCell(doc, left, y, tableAt(4) - left, 9, 'SAC CODE NO : 998525 Guard Services', { align: 'center', bold: true, fontSize: 10 });
      drawCell(doc, tableAt(4), y, columnAt(4), 9, 'Total Rs.', { align: 'center', bold: true, fontSize: 10 });
      drawCell(doc, tableAt(5), y, amountWidth, 9, amount(sacTaxable), { align: 'right', bold: true, fontSize: 11 });
      y += 9;

      const gstRowsStartY = y;

      // GST Rows
      // if (billing.sgstAmount > 0) {
      drawCell(doc, tableAt(2), y, calculationRightLabelWidth, 10, `Add - SGST @ ${sgstPercent}%`, { fontSize: 10 });
      drawCell(doc, tableAt(5), y, amountWidth, 10, amount(billing.sgstAmount), { align: 'right', bold: true, fontSize: 11 });
      y += 10;
      // }
      // if (billing.cgstAmount > 0) {
      drawCell(doc, tableAt(2), y, calculationRightLabelWidth, 10, `Add - CGST @ ${cgstPercent}%`, { fontSize: 10 });
      drawCell(doc, tableAt(5), y, amountWidth, 10, amount(billing.cgstAmount), { align: 'right', bold: true, fontSize: 11 });
      y += 10;
      // }
      // if (billing.igstAmount > 0) {
      drawCell(doc, tableAt(2), y, calculationRightLabelWidth, 10, `Add - IGST @ ${igstPercent}%`, { fontSize: 10 });
      drawCell(doc, tableAt(5), y, amountWidth, 10, amount(billing.igstAmount), { align: 'right', bold: true, fontSize: 11 });
      y += 10;
      // }

      // Statutory Box on the left (next to GST rows)
      const statutoryBoxHeight = Math.max(20, y - gstRowsStartY);
      doc.rect(left, gstRowsStartY, calculationLeftWidth, statutoryBoxHeight);
      doc.rect(tableAt(2), gstRowsStartY, tableWidth - calculationLeftWidth, statutoryBoxHeight); // Complete the right box borders

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);

      const dynamicStatutory = [
        `PAN No. ${companyInfo?.panNo || ''}`,
        `PF Code No.-${companyInfo?.pfCode || ''}`,
        `ESIC Code No.-${companyInfo?.esicCode || ''}`,
        `GSTIN Code No.-${companyInfo?.gstNo || ''}`,
      ];

      // Single column for readability, but compact spacing
      dynamicStatutory.forEach((detail, idx) => {
        if (detail) {
          doc.text(detail, left + 2, gstRowsStartY + 5 + idx * 4.5);
        }
      });

      // Adjust y if statutory box was taller than the rows
      if (y < gstRowsStartY + statutoryBoxHeight) y = gstRowsStartY + statutoryBoxHeight;
    } else {
      // Dynamic footer for non-GST (match math and layout)
      const renderExtraRow = (label: string, value: number, isLess = false) => {
        const h = 9;
        drawCell(doc, tableAt(2), y, calculationRightLabelWidth, h, `${isLess ? 'Less' : 'Add'} - ${label}`, { fontSize: 10 });
        drawCell(doc, tableAt(5), y, amountWidth, h, amount(isLess ? -value : value), { align: 'right', bold: true, fontSize: 11 });
        y += h;
      };

      if (billing.servicePenalty > 0) renderExtraRow('Service Penalty', billing.servicePenalty, true);
      if (billing.esicAmount > 0) renderExtraRow('ESIC Charges', billing.esicAmount);
      if (Number(billing.roomRent || 0) > 0) renderExtraRow('Room Rent', Number(billing.roomRent));
      if (billing.transportCharges > 0) renderExtraRow('Transport Charges', billing.transportCharges);

      // Service Charge Row
      const schH = 10;
      drawCell(doc, tableAt(2), y, calculationRightLabelWidth, schH, `Add - Service Charges @ ${serviceChargePercent}%`, { fontSize: 10 });
      drawCell(doc, tableAt(5), y, amountWidth, schH, amount(billing.serviceChargeAmount), { align: 'right', bold: true, fontSize: 11 });
      y += schH;

      renderExtraRow(`SGST @ ${sgstPercent}%`, billing.sgstAmount || 0);
      renderExtraRow(`CGST @ ${cgstPercent}%`, billing.cgstAmount || 0);
      renderExtraRow(`IGST @ ${igstPercent || 18}%`, billing.igstAmount || 0);

      // Draw large empty boxes for S.No and Particulars columns
      const footerHeight = y - beforeFooterY;
      doc.rect(left, beforeFooterY, columnAt(0), footerHeight);
      doc.rect(tableAt(1), beforeFooterY, columnAt(1), footerHeight);
    }


    // Net Total Rs.
    drawCell(doc, left, y, tableWidth - amountWidth, 10, 'Net Total Rs.', {
      align: 'right',
      bold: true,
      fontSize: 12,
    });
    drawCell(doc, tableAt(5), y, amountWidth, 10, amount(billing.totalAmount), {
      align: 'right',
      bold: true,
      fontSize: 12,
    });
    y += 10;

    // Words
    drawCell(
      doc,
      left,
      y,
      tableWidth,
      10,
      `Total Rs. In Words : ${numberToWords(billing.totalAmount)}`,
      { bold: true, fontSize: 11 },
    );
    y += 10;

    if (isGstBill) {
      // Remark/Bank details
      if (billing.remark?.trim()) {
        drawCell(doc, left, y, tableWidth, 10, `Remark : ${billing.remark}`, {
          bold: true,
          fontSize: 11,
          valign: 'top',
        });
        y += 10;
      }

      doc.rect(left, y, tableWidth, 34);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);

      const dynamicBankDetails = [
        `Name :- ${companyInfo?.bankName?.toUpperCase() || ''}`,
        `A/c No :- ${companyInfo?.companyAccountNumber || ''}`,
        `IFSC Code :- ${companyInfo?.ifscCode || ''}`,
        `Bank :- ${companyInfo ? `${companyInfo.bankBranch || ''}` : ''}`,
      ];

      dynamicBankDetails.forEach((detail, index) => {
        doc.text(detail, left + 2, y + 10 + index * 5);
      });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text(`For ${companyInfo?.name || ''}`, right - 4, y + 29, {
        align: 'right',
      });
    } else {
      // Remark and Empty box
      if (billing.remark?.trim()) {
        drawCell(doc, left, y, tableWidth, 18, `Remark : ${billing.remark}`, {
          bold: true,
          fontSize: 11,
          valign: 'top',
        });
        y += 18;
      }
      doc.rect(left, y, tableWidth, 18);
    }

    return doc;
  };

  const handleDownloadBillingPdf = async (billing: Billing) => {
    const clientCompany = clientCompanies.find(
      (company) => company.companyName === billing.companyName,
    );
    if (!clientCompany) {
      setError('Client company details not found for this bill');
      return;
    }

    try {
      setDownloadingPdfId(String(billing.id));
      setError(null);
      const doc = await buildBillingPdf(billing, clientCompany);
      const filename = `ISB1-Bill-${billing.companyName.replace(/\s+/g, '')}.pdf`;
      savePdf(doc, filename);
    } catch (err) {
      setError('Failed to generate billing PDF');
      console.error('generate billing PDF error', err);
    } finally {
      setDownloadingPdfId(null);
    }
  };

  if (isAuthenticated && !isAdmin && !isAssistant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-md">
          <div className="mb-4 text-6xl text-red-500">Access</div>
          <h1 className="mb-2 text-2xl font-bold text-gray-900">Access Denied</h1>
          <p className="text-gray-600">
            You don&apos;t have permission to access this page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <Header currentPage="billing" />
        <main className="mx-auto max-w-7xl px-0 py-6 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold text-gray-900">Billing</h1>
          </div>

          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="rounded-lg bg-white shadow">
            <div className="border-b border-gray-200 px-4 py-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <form onSubmit={handleSearch} className="flex flex-1 gap-2">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by company, bill no, month or designation"
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-gray-600 px-4 py-2 text-white hover:bg-gray-700"
                  >
                    Search
                  </button>
                </form>
                <button
                  onClick={handleAdd}
                  className="flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add New
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-8 text-center text-gray-500">Loading...</div>
              ) : records.length === 0 ? (
                <div className="p-8 text-center text-gray-500">No records found</div>
              ) : (
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                        Company
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                        Bill
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                        Month
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                        Total Amount
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {records.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {item.companyName}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          <div>{item.billNo || '-'}</div>
                          <div className="text-xs text-gray-500">{item.billDate}</div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {item.month} ({item.monthDays} days)
                        </td>
                        <td className="px-4 py-3 text-right text-sm text-gray-900">
                          {item.totalAmount.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-right text-sm">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleEdit(item)}
                              className="rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDownloadBillingPdf(item)}
                              disabled={downloadingPdfId === String(item.id)}
                              className="rounded bg-green-600 px-3 py-1 text-white hover:bg-green-700 disabled:opacity-50"
                            >
                              PDF
                            </button>
                            <button
                              onClick={() => {
                                setSelectedRecord(item);
                                setShowDeleteConfirm(true);
                              }}
                              disabled={deletingId === item.id.toString()}
                              className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {(currentPage > 1 || records.length === limit) && (
              <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3">
                <p className="text-sm text-gray-700">
                  Page {currentPage} ({totalRecords} records)
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => fetchRecords(currentPage - 1, searchTerm)}
                    disabled={currentPage === 1}
                    className="rounded-md border px-3 py-1 text-sm disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => fetchRecords(currentPage + 1, searchTerm)}
                    disabled={records.length < limit}
                    className="rounded-md border px-3 py-1 text-sm disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[95vh] w-full max-w-6xl overflow-y-auto rounded-lg bg-white">
              <div className="flex items-center justify-between border-b px-6 py-4">
                <h2 className="text-xl font-semibold text-gray-900">
                  {selectedRecord ? 'Edit' : 'Add'} Billing
                </h2>
                <button
                  onClick={() => {
                    setShowModal(false);
                    setError(null);
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="p-6">
                {error && (
                  <div className="mb-4 rounded-md bg-red-50 p-4 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Company Name *
                      </label>
                      <select
                        required
                        value={formData.companyName}
                        onChange={(e) => {
                          const nextCompany = clientCompanies.find(
                            (company) => company.companyName === e.target.value,
                          );
                          const isGstCompany = Boolean(nextCompany?.gstNo?.trim());
                          setFormData((prev) => ({
                            ...prev,
                            companyName: e.target.value,
                            billingType: isGstCompany ? 'gst' : 'without_gst',
                            billNo: isGstCompany ? prev.billNo : '',
                            shortDutiesAmount: isGstCompany
                              ? prev.shortDutiesAmount
                              : 0,
                            extraDutiesAmount: isGstCompany
                              ? prev.extraDutiesAmount
                              : 0,
                            roomRent: isGstCompany ? 0 : prev.roomRent,
                            isPf: false,
                            isEsic: false,
                            isServiceCharge: false,
                            serviceChargePercent: nextCompany?.serviceCharges ?? 0,
                            isSgst: false,
                            isCgst: false,
                            isIgst: false,
                          }));
                        }}
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      >
                        <option value="">Select company</option>
                        {clientCompanies.map((company) => (
                          <option key={company.id} value={company.companyName}>
                            {company.companyName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Month *
                      </label>
                      <select
                        required
                        value={formData.month}
                        onChange={(e) => {
                          const monthDays = getMonthDays(e.target.value);
                          setFormData((prev) => ({
                            ...prev,
                            month: e.target.value,
                            monthDays,
                          }));
                          setItemForm((prev) => ({
                            ...prev,
                            days: prev.noOfPersonnel
                              ? getDefaultItemDays(monthDays, prev.noOfPersonnel)
                              : prev.days,
                          }));
                        }}
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      >
                        {monthOptions.map((month) => (
                          <option key={month} value={month}>
                            {month}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Days
                      </label>
                      <input
                        type="number"
                        readOnly
                        value={formData.monthDays}
                        className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Bill Date *
                      </label>
                      <input
                        required
                        type="date"
                        value={formData.billDate}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, billDate: e.target.value }))
                        }
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                    {isSelectedCompanyGst && (
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Bill No *
                        </label>
                        <input
                          required
                          type="text"
                          value={formData.billNo || ''}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              billNo: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border border-gray-300 px-3 py-2"
                        />
                      </div>
                    )}
                  </div>

                  <div className="rounded-md border border-gray-200 p-4">
                    <h3 className="mb-3 text-lg font-medium text-gray-900">
                      Billing Items
                    </h3>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
                      <select
                        value={itemForm.designation}
                        onChange={(e) => {
                          const detail = selectedCompany?.designationDetails.find(
                            (designationDetail) =>
                              designationDetail.designation === e.target.value,
                          );
                          setItemForm((prev) => ({
                            ...prev,
                            designation: e.target.value,
                            ratePerHead: detail
                              ? String(detail.ratePerHead)
                              : prev.ratePerHead,
                          }));
                        }}
                        className="rounded-md border border-gray-300 px-3 py-2"
                      >
                        <option value="">Designation</option>
                        {(selectedCompany?.designationDetails || []).map((detail) => (
                          <option key={detail.designation} value={detail.designation}>
                            {detail.designation}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="0"
                        placeholder="Rate Per Head"
                        value={itemForm.ratePerHead}
                        onChange={(e) =>
                          setItemForm((prev) => ({
                            ...prev,
                            ratePerHead: e.target.value,
                          }))
                        }
                        className="rounded-md border border-gray-300 px-3 py-2"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="No. of Personnel"
                        value={itemForm.noOfPersonnel}
                        onChange={(e) =>
                          setItemForm((prev) => ({
                            ...prev,
                            noOfPersonnel: e.target.value,
                            days: getDefaultItemDays(
                              formData.monthDays,
                              e.target.value,
                            ),
                          }))
                        }
                        className="rounded-md border border-gray-300 px-3 py-2"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Days"
                        value={itemForm.days}
                        onChange={(e) =>
                          setItemForm((prev) => ({ ...prev, days: e.target.value }))
                        }
                        className="rounded-md border border-gray-300 px-3 py-2"
                      />
                      <button
                        type="button"
                        onClick={addBillingItem}
                        className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                      >
                        {editingItemIndex !== null ? 'UPDATE' : 'ADD'}
                      </button>
                    </div>

                    {formData.items.length > 0 && (
                      <div className="mt-4 overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-sm">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-3 py-2 text-left font-medium text-gray-600">
                                Designation
                              </th>
                              <th className="px-3 py-2 text-right font-medium text-gray-600">
                                Rate
                              </th>
                              <th className="px-3 py-2 text-right font-medium text-gray-600">
                                Personnel
                              </th>
                              <th className="px-3 py-2 text-right font-medium text-gray-600">
                                Days
                              </th>
                              <th className="px-3 py-2 text-right font-medium text-gray-600">
                                Amount
                              </th>
                              <th className="px-3 py-2 text-right font-medium text-gray-600">
                                Actions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {formData.items.map((item, index) => (
                              <tr key={`${item.designation}-${index}`}>
                                <td className="px-3 py-2">{item.designation}</td>
                                <td className="px-3 py-2 text-right">
                                  {item.ratePerHead.toFixed(2)}
                                </td>
                                <td className="px-3 py-2 text-right">
                                  {item.noOfPersonnel}
                                </td>
                                <td className="px-3 py-2 text-right">{item.days}</td>
                                <td className="px-3 py-2 text-right">
                                  {item.amount.toFixed(2)}
                                </td>
                                <td className="px-3 py-2 text-right">
                                  <div className="flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleEditItem(index)}
                                      className="inline-flex rounded bg-blue-600 p-2 text-white hover:bg-blue-700"
                                    >
                                      <Edit className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeBillingItem(index)}
                                      className="inline-flex rounded bg-red-600 p-2 text-white hover:bg-red-700"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="text-center text-lg font-semibold text-gray-900">
                    Sub Total : {totals.subTotal.toFixed(2)}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
                    {(isSelectedCompanyGst
                      ? gstAmountFields
                      : withoutGstAmountFields
                    ).map(({ label, key }) => (
                      <div key={key}>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          {label}
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={Number(formData[key] || 0)}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              [key]: Number(e.target.value),
                            }))
                          }
                          className="w-full rounded-md border border-gray-300 px-3 py-2"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="mt-4">
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Remark
                    </label>
                    <textarea
                      value={formData.remark}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, remark: e.target.value }))
                      }
                      disabled={isCompanyRemarked}
                      rows={2}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 disabled:bg-gray-100 disabled:cursor-not-allowed"
                      placeholder={
                        isCompanyRemarked
                          ? "Company remark is set and cannot be changed here."
                          : "Enter optional remark for this bill..."
                      }
                    />
                    {isCompanyRemarked && (
                      <p className="mt-1 text-xs text-gray-500">
                        Remark is automatically filled from Client Company settings.
                      </p>
                    )}
                  </div>

                  <div className="space-y-3 rounded-md border border-gray-200 p-4">
                    <div className='max-w-[400px] flex flex-col items-start ml-auto'>
                      {isSelectedCompanyGst ? (
                        <>
                          <PercentageToggle
                            label="PF @ 12%"
                            checked={Boolean(formData.isPf)}
                            value={totals.pfAmount}
                            onChange={(checked) =>
                              setFormData((prev) => ({ ...prev, isPf: checked }))
                            }
                          />
                          <PercentageToggle
                            label="ESIC @ 3.25%"
                            checked={Boolean(formData.isEsic)}
                            value={totals.esicAmount}
                            onChange={(checked) =>
                              setFormData((prev) => ({ ...prev, isEsic: checked }))
                            }
                          />
                          <PercentageToggle
                            label={`Service Charge @ ${Number(
                              formData.serviceChargePercent || 0,
                            )}%`}
                            checked={Boolean(formData.isServiceCharge)}
                            value={totals.serviceChargeAmount}
                            onChange={(checked) =>
                              setFormData((prev) => ({
                                ...prev,
                                isServiceCharge: checked,
                              }))
                            }
                          />
                          <PercentageToggle
                            label="SGST @ 9%"
                            checked={Boolean(formData.isSgst)}
                            value={totals.sgstAmount}
                            onChange={(checked) =>
                              setFormData((prev) => ({ ...prev, isSgst: checked }))
                            }
                          />
                          <PercentageToggle
                            label="CGST @ 9%"
                            checked={Boolean(formData.isCgst)}
                            value={totals.cgstAmount}
                            onChange={(checked) =>
                              setFormData((prev) => ({ ...prev, isCgst: checked }))
                            }
                          />
                          <PercentageToggle
                            label="IGST @ 18%"
                            checked={Boolean(formData.isIgst)}
                            value={totals.igstAmount}
                            onChange={(checked) =>
                              setFormData((prev) => ({ ...prev, isIgst: checked }))
                            }
                          />
                        </>
                      ) : (
                        <PercentageToggle
                          label={`Service Charge @ ${Number(
                            formData.serviceChargePercent || 0,
                          )}%`}
                          checked={Boolean(formData.isServiceCharge)}
                          value={totals.serviceChargeAmount}
                          onChange={(checked) =>
                            setFormData((prev) => ({
                              ...prev,
                              isServiceCharge: checked,
                            }))
                          }
                        />
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 rounded-md bg-gray-50 p-4 md:grid-cols-5">
                    <Summary label="Sub Total" value={totals.subTotal} />
                    {isSelectedCompanyGst ? (
                      <>
                        <Summary label="PF @ 12%" value={totals.pfAmount} />
                        <Summary label="ESIC @ 3.25%" value={totals.esicAmount} />
                        <Summary
                          label="Service Charge @ 0%"
                          value={totals.serviceChargeAmount}
                        />
                        <Summary label="SGST @ 9%" value={totals.sgstAmount} />
                        <Summary label="CGST @ 9%" value={totals.cgstAmount} />
                        <Summary label="IGST @ 18%" value={totals.igstAmount} />
                        <Summary
                          label="Room Rent"
                          value={Number(formData.roomRent || 0)}
                        />
                      </>
                    ) : (
                      <>
                        <Summary label="ESIC Charges" value={totals.esicAmount} />
                        <Summary
                          label="Room Rent"
                          value={Number(formData.roomRent || 0)}
                        />
                      </>
                    )}
                    <Summary label="Total Amount" value={totals.totalAmount} strong />
                  </div>

                  <div className="flex justify-end gap-3 border-t pt-4">
                    <button
                      type="button"
                      onClick={() => setShowModal(false)}
                      className="rounded-md border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {isSubmitting ? 'Saving...' : selectedRecord ? 'Update' : 'Save'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {showDeleteConfirm && selectedRecord && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-lg bg-white p-6">
              <h3 className="mb-4 text-lg font-semibold text-gray-900">
                Delete Billing Record
              </h3>
              <p className="mb-6 text-gray-600">
                Delete bill {selectedRecord.billNo} for {selectedRecord.companyName}?
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="rounded-md border border-gray-300 px-4 py-2 text-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  disabled={deletingId === selectedRecord.id.toString()}
                  className="rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}

interface SummaryProps {
  label: string;
  value: number;
  strong?: boolean;
}

const Summary = ({ label, value, strong = false }: SummaryProps) => (
  <div className="rounded-md border border-gray-200 bg-white px-3 py-2">
    <div className="text-xs font-medium uppercase text-gray-500">{label}</div>
    <div
      className={
        strong
          ? 'mt-1 text-lg font-bold text-gray-900'
          : 'mt-1 text-sm font-semibold text-gray-900'
      }
    >
      {value.toFixed(2)}
    </div>
  </div>
);

interface PercentageToggleProps {
  label: string;
  checked: boolean;
  value: number;
  onChange: (checked: boolean) => void;
}

const PercentageToggle = ({
  label,
  checked,
  value,
  onChange,
}: PercentageToggleProps) => (
  <label className="flex items-center justify-center gap-3 text-lg font-medium text-gray-800">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="h-5 w-5 rounded border-gray-300"
    />
    <span>{label} :</span>
    <span className="min-w-[90px] text-left">{value.toFixed(2)}</span>
  </label>
);
