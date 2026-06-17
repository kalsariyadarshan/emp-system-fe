import React, { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { HAlignType, Styles } from 'jspdf-autotable';
import { ProtectedRoute } from '../components/AuthGuard';
import Header from '../components/Header';
import { useAuth } from '../context/auth-context';
import { billingApi } from '../utils/billing-api';
import { collectionApi } from '../utils/collection-api';
import type { Billing } from '../types/billing';
import type { Collection } from '../types/collection';
import { ChevronDown, ChevronUp, X, FileSpreadsheet, Building2, Plus, FileText, Trash2, MoreVertical, ExternalLink } from 'lucide-react';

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

const currentMonth = monthOptions[new Date().getMonth()] || 'January';
const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 10 }, (_, i) => String(currentYear - 5 + i));

interface TrackingData {
  receivedPayment: string;
  paymentDate: string;
  paymentMode: string;
  tdsAmt: string;
  othersDed: string;
  bankName: string;
  isPaid: boolean;
}

interface SavedCollectionItemForm extends TrackingData {
  billingId: string;
}

interface CollectionEditorRecord {
  id: string;
  companyName: string;
  billNo?: string;
  month: string;
  billDate: string;
  subTotal: number;
  sgstAmount: number;
  cgstAmount: number;
  igstAmount: number;
  totalAmount: number;
}

interface CollectionExportRow {
  serialNo: number;
  billDate: string;
  billingNos: string | number;
  companyName: string;
  grossAmt: number;
  sgstAmount: number;
  cgstAmount: number;
  igstAmount: number;
  netAmt: number;
  receivedPayment: number;
  paymentDate: string;
  paymentMode: string;
  tdsAmt: number;
  othersDed: number;
  bankName: string;
  paid: string;
}

export default function CollectionListPage() {
  const { user, isAuthenticated } = useAuth();
  const [records, setRecords] = useState<Billing[]>([]);
  const [savedCollections, setSavedCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedMonths, setSelectedMonths] = useState<string[]>([currentMonth]);
  const [selectedYear, setSelectedYear] = useState<string>(String(currentYear));
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showResultsModal, setShowResultsModal] = useState(false);
  const [selectedSavedCollection, setSelectedSavedCollection] = useState<Collection | null>(null);
  const [savedCollectionDraft, setSavedCollectionDraft] = useState<SavedCollectionItemForm[]>([]);
  const [savingSavedCollection, setSavingSavedCollection] = useState(false);
  const [deletingCollectionId, setDeletingCollectionId] = useState<string | number | null>(null);
  const [deleteTargetCollection, setDeleteTargetCollection] = useState<Collection | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [expandedIds, setExpandedIds] = useState<(string | number)[]>([]);
  const [trackingState, setTrackingState] = useState<Record<string | number, TrackingData>>({});
  const [activeMenuId, setActiveMenuId] = useState<string | number | null>(null);

  useEffect(() => {
    const handleScroll = () => setActiveMenuId(null);
    window.addEventListener('scroll', handleScroll, true);
    return () => window.removeEventListener('scroll', handleScroll, true);
  }, []);

  const isAdmin = user?.role?.id === '1';

  const createEmptyTracking = (bills: Billing[]) => {
    const nextTracking: Record<string | number, TrackingData> = {};

    bills.forEach((bill) => {
      nextTracking[bill.id] = {
        receivedPayment: '',
        paymentDate: '',
        paymentMode: '',
        tdsAmt: '',
        othersDed: '',
        bankName: '',
        isPaid: false,
      };
    });

    return nextTracking;
  };

  const mapCollectionItemToDraft = (collection: Collection): SavedCollectionItemForm[] => {
    return collection.items.map((item) => ({
      billingId: item.billingId,
      receivedPayment: item.receivedPayment?.toString() || '',
      paymentDate: item.paymentDate || '',
      paymentMode: item.paymentMode || '',
      tdsAmt: item.tdsAmt?.toString() || '',
      othersDed: item.othersDed?.toString() || '',
      bankName: item.bankName || '',
      isPaid: item.isPaid || false,
    }));
  };

  const findBillById = (billingId: string) =>
    records.find((record) => String(record.id) === billingId);

  const parseAmount = (value: string | number | undefined) => {
    if (typeof value === 'number') {
      return value;
    }

    const parsed = Number(value || 0);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const formatDisplayDate = (value: string | Date | undefined) => {
    if (!value) {
      return '';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return '';
    }

    return new Intl.DateTimeFormat('en-GB').format(date).replace(/\//g, '.');
  };

  const formatCompanyName = (companyName: string) => {
    const trimmedName = String(companyName ?? '').trim();

    if (trimmedName.length === 0) {
      return '';
    }

    const normalizedName = trimmedName.replace(/^m\/s\.?\s*/i, '');
    return `M/s. ${normalizedName}`;
  };

  const buildExportRows = (exportRecords: CollectionEditorRecord[], exportTracking: Record<string, TrackingData>) =>
    exportRecords.map((record, index) => {
      const tracking = exportTracking[record.id] || {
        receivedPayment: '',
        paymentDate: '',
        paymentMode: '',
        tdsAmt: '',
        othersDed: '',
        bankName: '',
        isPaid: false,
      };

      return {
        serialNo: index + 1,
        billDate: formatDisplayDate(record.billDate),
        billingNos: record.billNo || 0,
        companyName: formatCompanyName(record.companyName),
        grossAmt: record.subTotal || 0,
        sgstAmount: record.sgstAmount || 0,
        cgstAmount: record.cgstAmount || 0,
        igstAmount: record.igstAmount || 0,
        netAmt: record.totalAmount || 0,
        receivedPayment: parseAmount(tracking.receivedPayment),
        paymentDate: formatDisplayDate(tracking.paymentDate),
        paymentMode: tracking.paymentMode || '',
        tdsAmt: parseAmount(tracking.tdsAmt),
        othersDed: parseAmount(tracking.othersDed),
        bankName: tracking.bankName || '',
        paid: tracking.isPaid ? 'PAID' : '',
      } satisfies CollectionExportRow;
    });

  const getExportHeaders = () => [
    'S.NO.',
    'BILL DATE',
    'BILLING NOS',
    'NAME OF COMPANY',
    'GROSS AMT',
    'SGST 9%',
    'CGST 9%',
    'IGST 18%',
    'NET AMT',
    'RECEIVED PAYMENT',
    'PAYMENT DATE',
    'PAYMENT MODE',
    'TDS AMT',
    "OTHER'S DED.",
    'BANK NAME',
    'PAID',
  ];

  const getExportTotals = (rows: CollectionExportRow[]) => {
    return rows.reduce(
      (totals, row) => ({
        grossAmt: totals.grossAmt + row.grossAmt,
        sgstAmount: totals.sgstAmount + row.sgstAmount,
        cgstAmount: totals.cgstAmount + row.cgstAmount,
        igstAmount: totals.igstAmount + row.igstAmount,
        netAmt: totals.netAmt + row.netAmt,
        receivedPayment: totals.receivedPayment + row.receivedPayment,
        tdsAmt: totals.tdsAmt + row.tdsAmt,
        othersDed: totals.othersDed + row.othersDed,
      }),
      {
        grossAmt: 0,
        sgstAmount: 0,
        cgstAmount: 0,
        igstAmount: 0,
        netAmt: 0,
        receivedPayment: 0,
        tdsAmt: 0,
        othersDed: 0,
      },
    );
  };

  const getExportRowsForCurrentView = () => {
    const exportTracking: Record<string, TrackingData> = Object.fromEntries(
      editorRecords.map((record) => [record.id, getEditorTrackingData(record.id)]),
    );

    return buildExportRows(editorRecords, exportTracking);
  };

  const getExportRowsForSavedCollection = (collection: Collection) => {
    const exportRecords = collection.items.map((item) => {
      const bill = findBillById(item.billingId);

      if (bill) {
        return {
          id: String(bill.id),
          companyName: bill.companyName,
          billNo: bill.billNo,
          month: bill.month,
          billDate: bill.billDate,
          subTotal: bill.subTotal,
          sgstAmount: bill.sgstAmount,
          cgstAmount: bill.cgstAmount,
          igstAmount: bill.igstAmount,
          totalAmount: bill.totalAmount,
        };
      }

      return {
        ...buildFallbackBillRecord(item.billingId),
        month: collection.month,
        billDate: `${collection.year}-01-01`,
      };
    });

    const exportTracking: Record<string, TrackingData> = Object.fromEntries(
      collection.items.map((item) => [
        item.billingId,
        {
          receivedPayment: item.receivedPayment?.toString() || '',
          paymentDate: item.paymentDate || '',
          paymentMode: item.paymentMode || '',
          tdsAmt: item.tdsAmt?.toString() || '',
          othersDed: item.othersDed?.toString() || '',
          bankName: item.bankName || '',
          isPaid: item.isPaid || false,
        },
      ]),
    );

    return buildExportRows(exportRecords, exportTracking);
  };

  const downloadCollectionExcel = async (rows: CollectionExportRow[], fileLabel: string) => {
    if (rows.length === 0) {
      window.alert('No collection records found to export.');
      return;
    }

    const XLSX = await import('xlsx');
    const totals = getExportTotals(rows);
    const worksheetData = [
      getExportHeaders(),
      ...rows.map((row) => [
        row.serialNo,
        row.billDate,
        row.billingNos,
        row.companyName,
        row.grossAmt,
        row.sgstAmount,
        row.cgstAmount,
        row.igstAmount,
        row.netAmt,
        row.receivedPayment,
        row.paymentDate,
        row.paymentMode,
        row.tdsAmt,
        row.othersDed,
        row.bankName,
        row.paid,
      ]),
      [
        '',
        '',
        '',
        'TOTAL',
        totals.grossAmt,
        totals.sgstAmount,
        totals.cgstAmount,
        totals.igstAmount,
        totals.netAmt,
        totals.receivedPayment,
        '',
        '',
        totals.tdsAmt,
        totals.othersDed,
        '',
        '',
      ],
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    const sheetRange = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    for (let columnIndex = sheetRange.s.c; columnIndex <= sheetRange.e.c; columnIndex += 1) {
      const cellAddress = XLSX.utils.encode_cell({ r: 0, c: columnIndex });
      const cell = worksheet[cellAddress];

      if (!cell) {
        continue;
      }

      cell.s = {
        fill: {
          patternType: 'solid',
          fgColor: { rgb: 'FFF200' },
        },
        font: {
          bold: true,
          color: { rgb: '000000' },
        },
        alignment: {
          horizontal: 'center',
          vertical: 'center',
          wrapText: true,
        },
        border: {
          top: { style: 'thin', color: { rgb: '000000' } },
          bottom: { style: 'thin', color: { rgb: '000000' } },
          left: { style: 'thin', color: { rgb: '000000' } },
          right: { style: 'thin', color: { rgb: '000000' } },
        },
      };
    }

    const totalRowIndex = rows.length + 1;
    for (let columnIndex = sheetRange.s.c; columnIndex <= sheetRange.e.c; columnIndex += 1) {
      const cellAddress = XLSX.utils.encode_cell({ r: totalRowIndex, c: columnIndex });
      const cell = worksheet[cellAddress];

      if (!cell) {
        continue;
      }

      cell.s = {
        font: {
          bold: true,
          color: { rgb: '000000' },
        },
        fill: {
          patternType: 'solid',
          fgColor: { rgb: 'E5E7EB' },
        },
        border: {
          top: { style: 'thin', color: { rgb: '000000' } },
          bottom: { style: 'thin', color: { rgb: '000000' } },
          left: { style: 'thin', color: { rgb: '000000' } },
          right: { style: 'thin', color: { rgb: '000000' } },
        },
      };
    }

    worksheet['!cols'] = [
      { wch: 8 },
      { wch: 14 },
      { wch: 14 },
      { wch: 40 },
      { wch: 14 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 14 },
      { wch: 18 },
      { wch: 14 },
      { wch: 16 },
      { wch: 12 },
      { wch: 14 },
      { wch: 24 },
      { wch: 10 },
    ];
    worksheet['!rows'] = [{ hpt: 24 }];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Collection List');
    XLSX.writeFile(workbook, `${fileLabel}.xlsx`);
  };

  const downloadCollectionPdf = (rows: CollectionExportRow[], title: string, fileLabel: string) => {
    if (rows.length === 0) {
      window.alert('No collection records found to export.');
      return;
    }

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a3',
    });

    const totals = getExportTotals(rows);
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 10;
    const tableWidth = pageWidth - margin * 2;
    const columnWidths = [
      12,
      22,
      20,
      64,
      19,
      16,
      16,
      16,
      19,
      22,
      21,
      20,
      16,
      18,
      34,
      15,
    ];
    const totalColumnWidth = columnWidths.reduce((sum, width) => sum + width, 0);
    const scale = tableWidth / totalColumnWidth;
    const scaledColumnStyles: Record<string, Partial<Styles>> = {};

    columnWidths.forEach((width, index) => {
      const halign: HAlignType =
        index === 3 || index === 14
          ? 'left'
          : index >= 4 && index !== 10 && index !== 11 && index !== 15
            ? 'right'
            : 'center';

      scaledColumnStyles[String(index)] = {
        cellWidth: Number((width * scale).toFixed(2)),
        halign,
        ...(index >= 5 && index <= 7 ? { textColor: [255, 0, 0] } : {}),
      };
    });

    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(title, margin, 14);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Total Companies: ${rows.length}`, margin, 19);
    doc.text(`Total Amount: ${totals.netAmt.toFixed(2)}`, margin + 55, 19);

    autoTable(doc, {
      startY: 24,
      head: [getExportHeaders()],
      body: rows.map((row) => [
        row.serialNo,
        row.billDate,
        row.billingNos,
        row.companyName,
        row.grossAmt.toFixed(2),
        row.sgstAmount.toFixed(2),
        row.cgstAmount.toFixed(2),
        row.igstAmount.toFixed(2),
        row.netAmt.toFixed(2),
        row.receivedPayment.toFixed(2),
        row.paymentDate,
        row.paymentMode,
        row.tdsAmt.toFixed(2),
        row.othersDed.toFixed(2),
        row.bankName,
        row.paid,
      ]),
      foot: [[
        '',
        '',
        '',
        'TOTAL',
        totals.grossAmt.toFixed(2),
        totals.sgstAmount.toFixed(2),
        totals.cgstAmount.toFixed(2),
        totals.igstAmount.toFixed(2),
        totals.netAmt.toFixed(2),
        totals.receivedPayment.toFixed(2),
        '',
        '',
        totals.tdsAmt.toFixed(2),
        totals.othersDed.toFixed(2),
        '',
        '',
      ]],
      theme: 'grid',
      margin: { left: margin, right: margin, top: margin, bottom: margin },
      tableWidth,
      showFoot: 'lastPage',
      styles: {
        fontSize: 8,
        cellPadding: 1.5,
        lineColor: [0, 0, 0],
        lineWidth: 0.1,
        overflow: 'linebreak',
        textColor: [0, 0, 0],
      },
      headStyles: {
        fillColor: [243, 244, 246],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        halign: 'center',
        valign: 'middle',
        lineColor: [0, 0, 0],
        lineWidth: 0.2,
        fontSize: 8.5,
      },
      footStyles: {
        fillColor: [229, 231, 235],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        lineColor: [0, 0, 0],
        lineWidth: 0.2,
      },
      bodyStyles: {
        valign: 'middle',
      },
      columnStyles: scaledColumnStyles,
    });

    doc.save(`${fileLabel}.pdf`);
  };

  const downloadSummaryExcel = async (rows: CollectionExportRow[], fileLabel: string) => {
    if (rows.length === 0) {
      window.alert('No collection records found to export.');
      return;
    }

    const XLSX = await import('xlsx');

    // Group by company name
    const summaryMap = new Map<string, number>();
    rows.forEach((row) => {
      const company = row.companyName;
      summaryMap.set(company, (summaryMap.get(company) || 0) + row.netAmt);
    });

    const summaryRows = Array.from(summaryMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([company, total], index) => [index + 1, company, total]);

    const totalSum = Array.from(summaryMap.values()).reduce((sum, val) => sum + val, 0);

    const worksheetData = [
      ['S.NO.', 'COMPANY NAME', 'TOTAL AMOUNT'],
      ...summaryRows,
      ['', 'TOTAL', totalSum],
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    // Basic column widths
    worksheet['!cols'] = [
      { wch: 10 },
      { wch: 50 },
      { wch: 20 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Summary');
    XLSX.writeFile(workbook, `${fileLabel}-summary.xlsx`);
  };

  const downloadSummaryPdf = (rows: CollectionExportRow[], title: string, fileLabel: string) => {
    if (rows.length === 0) {
      window.alert('No collection records found to export.');
      return;
    }

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    // Group by company name
    const summaryMap = new Map<string, number>();
    rows.forEach((row) => {
      const company = row.companyName;
      summaryMap.set(company, (summaryMap.get(company) || 0) + row.netAmt);
    });

    const summaryRows = Array.from(summaryMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([company, total], index) => [
        index + 1,
        company,
        total.toFixed(2),
      ]);

    const totalSum = Array.from(summaryMap.values()).reduce((sum, val) => sum + val, 0);

    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(title, 14, 15);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text('Collection Summary Report', 14, 21);

    autoTable(doc, {
      startY: 26,
      head: [['S.NO.', 'COMPANY NAME', 'TOTAL AMOUNT']],
      body: summaryRows,
      foot: [['', 'TOTAL', totalSum.toFixed(2)]],
      theme: 'grid',
      headStyles: {
        fillColor: [243, 244, 246],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        halign: 'center',
        valign: 'middle',
        lineColor: [0, 0, 0],
        lineWidth: 0.1,
      },
      footStyles: {
        fillColor: [243, 244, 246],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 20, halign: 'center' },
        1: { cellWidth: 'auto', halign: 'left' },
        2: { cellWidth: 40, halign: 'right' },
      },
      styles: {
        fontSize: 10,
        cellPadding: 3,
        lineColor: [0, 0, 0],
        lineWidth: 0.1,
      },
    });

    doc.save(`${fileLabel}-summary.pdf`);
  };

  const handleExportCurrentPdf = () => {
    const title = selectedSavedCollection
      ? `Collection List - ${selectedSavedCollection.month} ${selectedSavedCollection.year}`
      : `Collection List - ${selectedMonths.join(', ') || 'All Months'} ${selectedYear || ''}`.trim();
    const fileLabel = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    downloadCollectionPdf(getExportRowsForCurrentView(), title, fileLabel);
  };

  const handleExportCurrentExcel = async () => {
    const title = selectedSavedCollection
      ? `collection-list-${selectedSavedCollection.month}-${selectedSavedCollection.year}`
      : `collection-list-${selectedMonths.join('-') || 'all'}-${selectedYear || 'all'}`;

    await downloadCollectionExcel(getExportRowsForCurrentView(), title.toLowerCase());
  };

  const handleExportSummaryPdf = () => {
    const title = selectedSavedCollection
      ? `Collection Summary - ${selectedSavedCollection.month} ${selectedSavedCollection.year}`
      : `Collection Summary - ${selectedMonths.join(', ') || 'All Months'} ${selectedYear || ''}`.trim();
    const fileLabel = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    downloadSummaryPdf(getExportRowsForCurrentView(), title, fileLabel);
  };

  const handleExportSummaryExcel = async () => {
    const title = selectedSavedCollection
      ? `collection-summary-${selectedSavedCollection.month}-${selectedSavedCollection.year}`
      : `collection-summary-${selectedMonths.join('-') || 'all'}-${selectedYear || 'all'}`;

    await downloadSummaryExcel(getExportRowsForCurrentView(), title.toLowerCase());
  };

  const handleExportSavedPdf = (collection: Collection) => {
    const title = `Collection List - ${collection.month} ${collection.year}`;
    const fileLabel = `collection-list-${collection.month}-${collection.year}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');

    downloadCollectionPdf(getExportRowsForSavedCollection(collection), title, fileLabel);
  };

  const handleExportSavedExcel = async (collection: Collection) => {
    const fileLabel = `collection-list-${collection.month}-${collection.year}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');

    await downloadCollectionExcel(getExportRowsForSavedCollection(collection), fileLabel);
  };

  const handleExportSavedSummaryPdf = (collection: Collection) => {
    const title = `Collection Summary - ${collection.month} ${collection.year}`;
    const fileLabel = `collection-summary-${collection.month}-${collection.year}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');

    downloadSummaryPdf(getExportRowsForSavedCollection(collection), title, fileLabel);
  };

  const handleExportSavedSummaryExcel = async (collection: Collection) => {
    const fileLabel = `collection-summary-${collection.month}-${collection.year}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');

    await downloadSummaryExcel(getExportRowsForSavedCollection(collection), fileLabel);
  };

  const buildFallbackBillRecord = (billingId: string): CollectionEditorRecord => ({
    id: billingId,
    companyName: 'Unknown Company',
    billNo: '',
    month: selectedSavedCollection?.month || currentMonth,
    billDate: `${selectedSavedCollection?.year || currentYear}-01-01`,
    subTotal: 0,
    sgstAmount: 0,
    cgstAmount: 0,
    igstAmount: 0,
    totalAmount: 0,
  });

  const fetchBillingRecords = async () => {
    try {
      setLoading(true);
      setError(null);

      const billingRecords = await billingApi.getAll({
        page: 1,
        limit: 1000,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
      const bills = billingRecords.data;
      setRecords(bills);
      setTrackingState(createEmptyTracking(bills));
    } catch (err) {
      setError('Failed to fetch records');
      console.error('fetch data error', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCollectionHistory = async () => {
    try {
      setHistoryLoading(true);
      const collections = await collectionApi.getAll();
      setSavedCollections(collections);
    } catch (err) {
      console.error('fetch collection history error', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    void fetchBillingRecords();
    void fetchCollectionHistory();
  }, []);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const recordYear = new Date(record.billDate).getFullYear().toString();
      const monthMatch = selectedMonths.length === 0 || selectedMonths.includes(record.month);
      const yearMatch = !selectedYear || recordYear === selectedYear;
      return monthMatch && yearMatch;
    });
  }, [records, selectedMonths, selectedYear]);

  const isEditorOpen = showResultsModal || Boolean(selectedSavedCollection);
  const isEditingSavedCollection = Boolean(selectedSavedCollection);

  const editorRecords = useMemo<CollectionEditorRecord[]>(() => {
    if (selectedSavedCollection) {
      return selectedSavedCollection.items.map((item) => {
        const bill = findBillById(item.billingId);

        if (bill) {
          return {
            id: String(bill.id),
            companyName: bill.companyName,
            billNo: bill.billNo,
            month: bill.month,
            billDate: bill.billDate,
            subTotal: bill.subTotal,
            sgstAmount: bill.sgstAmount,
            cgstAmount: bill.cgstAmount,
            igstAmount: bill.igstAmount,
            totalAmount: bill.totalAmount,
          };
        }

        return buildFallbackBillRecord(item.billingId);
      });
    }

    return filteredRecords.map((bill) => ({
      id: String(bill.id),
      companyName: bill.companyName,
      billNo: bill.billNo,
      month: bill.month,
      billDate: bill.billDate,
      subTotal: bill.subTotal,
      sgstAmount: bill.sgstAmount,
      cgstAmount: bill.cgstAmount,
      igstAmount: bill.igstAmount,
      totalAmount: bill.totalAmount,
    }));
  }, [filteredRecords, records, selectedSavedCollection]);

  const getEditorTrackingData = (id: string): TrackingData => {
    if (selectedSavedCollection) {
      return (
        savedCollectionDraft.find((item) => item.billingId === id) || {
          billingId: id,
          receivedPayment: '',
          paymentDate: '',
          paymentMode: '',
          tdsAmt: '',
          othersDed: '',
          bankName: '',
          isPaid: false,
        }
      );
    }

    return (
      trackingState[id] || {
        receivedPayment: '',
        paymentDate: '',
        paymentMode: '',
        tdsAmt: '',
        othersDed: '',
        bankName: '',
        isPaid: false,
      }
    );
  };

  const updateEditorTracking = (
    id: string,
    field: keyof TrackingData,
    value: string | boolean,
  ) => {
    if (selectedSavedCollection) {
      updateSavedCollectionItem(id, field, value);
      return;
    }

    updateTracking(id, field, value);
  };

  const toggleMonth = (month: string) => {
    setSelectedMonths((prev) =>
      prev.includes(month) ? prev.filter((m) => m !== month) : [...prev, month]
    );
  };

  const removeMonth = (month: string) => {
    setSelectedMonths((prev) => prev.filter((m) => m !== month));
  };

  const handleGenerate = () => {
    setShowFilterModal(false);
    setShowResultsModal(true);
    setSelectedSavedCollection(null);
    setExpandedIds([]);
  };

  const toggleExpand = (id: string | number) => {
    setExpandedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const updateTracking = (id: string | number, field: keyof TrackingData, value: any) => {
    setTrackingState((prev) => {
      const current = prev[id] || {
        receivedPayment: '',
        paymentDate: '',
        paymentMode: '',
        tdsAmt: '',
        othersDed: '',
        bankName: '',
        isPaid: false,
      };
      return {
        ...prev,
        [id]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const openSavedCollection = (collection: Collection) => {
    setShowResultsModal(false);
    setSelectedSavedCollection(collection);
    setSavedCollectionDraft(mapCollectionItemToDraft(collection));
    setExpandedIds(collection.items.map((item) => item.billingId));
  };

  const updateSavedCollectionItem = (
    billingId: string,
    field: keyof SavedCollectionItemForm,
    value: string | boolean,
  ) => {
    setSavedCollectionDraft((prev) =>
      prev.map((item) =>
        item.billingId === billingId
          ? {
            ...item,
            [field]: value,
          }
          : item,
      ),
    );
  };

  const handleSaveSavedCollection = async () => {
    if (!selectedSavedCollection) {
      return;
    }

    try {
      setSavingSavedCollection(true);

      const updated = await collectionApi.update(selectedSavedCollection.id, {
        items: savedCollectionDraft.map((item) => ({
          billingId: item.billingId,
          receivedPayment: item.receivedPayment ? parseFloat(item.receivedPayment) : 0,
          paymentDate: item.paymentDate,
          paymentMode: item.paymentMode,
          tdsAmt: item.tdsAmt ? parseFloat(item.tdsAmt) : 0,
          othersDed: item.othersDed ? parseFloat(item.othersDed) : 0,
          bankName: item.bankName,
          isPaid: item.isPaid,
        })),
      });

      setSelectedSavedCollection(updated);
      setSavedCollectionDraft(mapCollectionItemToDraft(updated));
      setSavedCollections((prev) =>
        prev.map((collection) =>
          collection.id === updated.id ? updated : collection,
        ),
      );
      alert('Collection updated successfully!');
    } catch (err) {
      console.error('Saved collection update failed', err);
      alert('Failed to update collection. Please try again.');
    } finally {
      setSavingSavedCollection(false);
    }
  };

  const closeEditorModal = () => {
    setShowResultsModal(false);
    setSelectedSavedCollection(null);
    setSavedCollectionDraft([]);
    setExpandedIds([]);
  };

  const handleDeleteCollection = (collection: Collection) => {
    setDeleteTargetCollection(collection);
  };

  const confirmDeleteCollection = async () => {
    if (!deleteTargetCollection) {
      return;
    }
    try {
      setDeletingCollectionId(deleteTargetCollection.id);
      await collectionApi.delete(deleteTargetCollection.id);
      setSavedCollections((prev) =>
        prev.filter((item) => item.id !== deleteTargetCollection.id),
      );

      if (selectedSavedCollection?.id === deleteTargetCollection.id) {
        closeEditorModal();
      }
    } catch (err) {
      console.error('Delete collection failed', err);
      alert('Failed to delete collection. Please try again.');
    } finally {
      setDeletingCollectionId(null);
      setDeleteTargetCollection(null);
    }
  };

  const handleSaveAll = async () => {
    if (!selectedYear || selectedMonths.length === 0) {
      alert('Please select at least one month and one year before saving.');
      return;
    }

    try {
      setSaving(true);

      const updatesByMonth: Record<string, any[]> = {};

      filteredRecords.forEach((bill) => {
        const data = trackingState[bill.id];
        if (!data) return;

        let monthItems = updatesByMonth[bill.month];
        if (!monthItems) {
          monthItems = [];
          updatesByMonth[bill.month] = monthItems;
        }

        monthItems.push({
          billingId: bill.id.toString(),
          receivedPayment: data.receivedPayment ? parseFloat(data.receivedPayment) : 0,
          paymentDate: data.paymentDate,
          paymentMode: data.paymentMode,
          tdsAmt: data.tdsAmt ? parseFloat(data.tdsAmt) : 0,
          othersDed: data.othersDed ? parseFloat(data.othersDed) : 0,
          bankName: data.bankName,
          isPaid: data.isPaid,
        });
      });

      const promises = Object.entries(updatesByMonth).map(([month, items]) => {
        return collectionApi.create({
          month,
          year: selectedYear,
          items,
        });
      });

      await Promise.all(promises);
      alert('Collection lists saved successfully!');
      setTrackingState(createEmptyTracking(records));
      await fetchCollectionHistory();
    } catch (err) {
      console.error('Save failed', err);
      alert('Failed to save collection report. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (isAuthenticated && !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-md">
          <div className="mb-4 text-6xl text-red-500">🚫</div>
          <h1 className="mb-2 text-2xl font-bold text-gray-900">
            Access Denied
          </h1>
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
        <Header currentPage="collection-list" />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-6 md:mb-8 text-center">
            <h1 className="text-xl md:text-2xl font-bold text-gray-900">
              Collection List
            </h1>
          </div>

          {error && (
            <div className="mx-auto mb-6 max-w-4xl rounded-md border border-red-100 bg-red-50 p-4 text-sm text-red-700 shadow-sm">
              {error}
            </div>
          )}

          <div className="rounded-lg bg-white shadow">
            <div className="border-b border-gray-200 px-4 py-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row flex-1 sm:items-center gap-4">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base md:text-lg font-semibold text-gray-900">Saved History</h2>
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                      {savedCollections.length}
                    </span>
                  </div>
                  <div className="flex-1 max-w-sm">
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search by month or year..."
                      className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <button
                  onClick={() => setShowFilterModal(true)}
                  className="flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 w-full lg:w-auto"
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Generate New List
                </button>
              </div>
            </div>

            {historyLoading ? (
              <div className="flex h-64 items-center justify-center flex-col space-y-4 bg-white">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
                <p className="text-gray-500 font-medium">Loading saved collections...</p>
              </div>
            ) : savedCollections.length === 0 ? (
              <div className="flex h-64 items-center justify-center flex-col space-y-3 bg-white">
                <FileSpreadsheet className="h-10 w-10 text-gray-300" />
                <p className="text-base font-semibold text-gray-700">No saved collections yet</p>
                <p className="text-sm text-gray-500">
                  Generate a collection list and save it to see history here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto min-h-[600px]">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Period
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Saved At
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Details
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Total Received
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Status
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {savedCollections
                      .filter((collection) => {
                        const searchLower = searchTerm.toLowerCase();
                        return (
                          collection.month.toLowerCase().includes(searchLower) ||
                          collection.year.toString().includes(searchLower)
                        );
                      })
                      .map((collection) => {
                        const totalReceived = collection.items.reduce(
                          (sum, entry) => sum + (entry.receivedPayment || 0),
                          0,
                        );
                        const paidCount = collection.items.filter((entry) => entry.isPaid).length;

                        return (
                          <tr
                            key={collection.id}
                            className="hover:bg-gray-50"
                          >
                            <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                              {collection.month} {collection.year}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-600">
                              {new Date(collection.createdAt).toLocaleString('en-IN', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {collection.items.length} items
                            </td>
                            <td className="px-4 py-3 text-sm font-medium text-gray-900">
                              ₹{totalReceived.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${paidCount === collection.items.length ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                {paidCount} / {collection.items.length} Paid
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className={`relative flex items-center justify-end ${activeMenuId === collection.id ? 'z-50' : ''}`}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMenuId(activeMenuId === collection.id ? null : collection.id);
                                  }}
                                  className={`flex h-8 w-8 items-center justify-center rounded-full transition-all duration-200 ${activeMenuId === collection.id ? 'bg-gray-100 text-gray-900 shadow-inner' : 'text-gray-400 hover:bg-gray-50 hover:text-gray-700'}`}
                                >
                                  <MoreVertical className="h-5 w-5" />
                                </button>

                                {activeMenuId === collection.id && (
                                  <>
                                    <div
                                      className="fixed inset-0 z-10"
                                      onClick={() => setActiveMenuId(null)}
                                    ></div>
                                    <div className="absolute right-0 top-full z-20 mt-2 w-56 origin-top-right rounded-xl bg-white p-1.5 shadow-[0_10px_30px_-5px_rgba(0,0,0,0.1),0_0_1px_rgba(0,0,0,0.2)] focus:outline-none">
                                      <button
                                        onClick={() => {
                                          openSavedCollection(collection);
                                          setActiveMenuId(null);
                                        }}
                                        className="group flex w-full items-center rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 transition-colors"
                                      >
                                        <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-md bg-blue-50 text-blue-600 group-hover:bg-blue-100">
                                          <ExternalLink className="h-4 w-4" />
                                        </div>
                                        <span className="font-medium">Open Record</span>
                                      </button>

                                      <div className="my-1.5 border-t border-gray-50"></div>

                                      <button
                                        onClick={() => {
                                          void handleExportSavedExcel(collection);
                                          setActiveMenuId(null);
                                        }}
                                        className="group flex w-full items-center rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-green-50 transition-colors"
                                      >
                                        <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-md bg-green-50 text-green-600 group-hover:bg-green-100">
                                          <FileSpreadsheet className="h-4 w-4" />
                                        </div>
                                        <span className="font-medium">Export Excel</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          handleExportSavedPdf(collection);
                                          setActiveMenuId(null);
                                        }}
                                        className="group flex w-full items-center rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-red-50 transition-colors"
                                      >
                                        <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-md bg-red-50 text-red-600 group-hover:bg-red-100">
                                          <FileText className="h-4 w-4" />
                                        </div>
                                        <span className="font-medium">Export PDF</span>
                                      </button>

                                      <button
                                        onClick={() => {
                                          void handleExportSavedSummaryExcel(collection);
                                          setActiveMenuId(null);
                                        }}
                                        className="group flex w-full items-center rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-emerald-50 transition-colors"
                                      >
                                        <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-md bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100">
                                          <FileSpreadsheet className="h-4 w-4" />
                                        </div>
                                        <span className="font-medium">Summary Excel</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          handleExportSavedSummaryPdf(collection);
                                          setActiveMenuId(null);
                                        }}
                                        className="group flex w-full items-center rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-rose-50 transition-colors"
                                      >
                                        <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-md bg-rose-50 text-rose-600 group-hover:bg-rose-100">
                                          <FileText className="h-4 w-4" />
                                        </div>
                                        <span className="font-medium">Summary PDF</span>
                                      </button>

                                      <div className="my-1.5 border-t border-gray-50"></div>

                                      <button
                                        onClick={() => {
                                          void handleDeleteCollection(collection);
                                          setActiveMenuId(null);
                                        }}
                                        disabled={deletingCollectionId === collection.id}
                                        className="group flex w-full items-center rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                                      >
                                        <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-md bg-red-50 text-red-600 group-hover:bg-red-100">
                                          <Trash2 className="h-4 w-4" />
                                        </div>
                                        <span className="font-semibold">{deletingCollectionId === collection.id ? 'Deleting...' : 'Delete Record'}</span>
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>

        {/* Filter Selection Modal */}
        {showFilterModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4">
            <div className="w-full max-w-md rounded-lg bg-white shadow-xl overflow-hidden">
              <div className="flex items-center justify-between border-b px-6 py-4">
                <h2 className="text-lg md:text-xl font-semibold text-gray-900">Report Filters</h2>
                <button
                  onClick={() => setShowFilterModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                {/* Multi-select Month */}
                <div className="relative">
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Select Billing Months
                  </label>
                  <div
                    className="flex min-h-[40px] cursor-pointer items-center justify-between rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-blue-500"
                    onClick={() => setIsMonthDropdownOpen(!isMonthDropdownOpen)}
                  >
                    <div className="flex flex-wrap gap-1">
                      {selectedMonths.length === 0 ? (
                        <span className="text-gray-400">Select months...</span>
                      ) : (
                        selectedMonths.map((month) => (
                          <span
                            key={month}
                            className="flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700"
                          >
                            {month}
                            <X
                              className="h-3 w-3 cursor-pointer hover:text-blue-900"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeMonth(month);
                              }}
                            />
                          </span>
                        ))
                      )}
                    </div>
                    {isMonthDropdownOpen ? (
                      <ChevronUp className="h-4 w-4 text-gray-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-gray-400" />
                    )}
                  </div>

                  {isMonthDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-[60]"
                        onClick={() => setIsMonthDropdownOpen(false)}
                      ></div>
                      <div className="absolute z-[70] mt-1 w-full rounded-md border border-gray-200 bg-white py-1 shadow-lg max-h-40 overflow-y-auto">
                        {monthOptions.map((month) => (
                          <div
                            key={month}
                            className="flex items-center px-3 py-2 hover:bg-blue-50 cursor-pointer text-sm"
                            onClick={() => toggleMonth(month)}
                          >
                            <div className={`mr-2 flex h-4 w-4 items-center justify-center rounded border transition-colors ${selectedMonths.includes(month) ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-300'}`}>
                              {selectedMonths.includes(month) && <div className="h-1 w-1 rounded-full bg-white" />}
                            </div>
                            <span className={selectedMonths.includes(month) ? 'text-blue-700 font-medium' : 'text-gray-700'}>{month}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Select Year */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Select Billing Year
                  </label>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Years</option>
                    {yearOptions.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <button
                    onClick={() => setShowFilterModal(false)}
                    className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleGenerate}
                    className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Generate Results
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Collection Editor Modal */}
        {isEditorOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 sm:p-4">
            <div className="flex h-full w-full max-w-5xl flex-col overflow-hidden sm:rounded-lg bg-white shadow-xl sm:max-h-[95vh]">
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b px-6 py-4">
                <h2 className="text-lg md:text-xl font-semibold text-gray-900 pr-4">
                  {selectedSavedCollection
                    ? `Edit: ${selectedSavedCollection.month} ${selectedSavedCollection.year}`
                    : 'Generated Records'}
                </h2>
                <button
                  onClick={closeEditorModal}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto bg-gray-50/30 p-6">
                <div className="mx-auto space-y-6">
                  {!isEditingSavedCollection && loading ? (
                    <div className="flex h-64 flex-col items-center justify-center space-y-4 rounded-lg bg-white">
                      <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
                      <p className="text-gray-500">Loading records...</p>
                    </div>
                  ) : editorRecords.length === 0 ? (
                    <div className="flex h-64 flex-col items-center justify-center space-y-3 rounded-lg border border-dashed border-gray-300 bg-white">
                      <FileSpreadsheet className="h-10 w-10 text-gray-300" />
                      <p className="text-gray-500">
                        {isEditingSavedCollection
                          ? 'No saved collection items found'
                          : 'No records found for the selected criteria'}
                      </p>
                    </div>
                  ) : (
                    editorRecords.map((record) => {
                      const tracking = getEditorTrackingData(record.id);
                      const isExpanded = expandedIds.includes(record.id);

                      return (
                        <div
                          key={record.id}
                          className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm"
                        >
                          {/* Record Header */}
                          <div
                            className="flex cursor-pointer items-start justify-between border-b bg-gray-50 px-3 py-3 md:px-4 md:items-center"
                            onClick={() => toggleExpand(record.id)}
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded bg-white border border-gray-200 text-gray-400">
                                <Building2 className="h-4 w-4" />
                              </div>
                              <div>
                                <h3 className="text-sm font-semibold text-gray-900">{record.companyName}</h3>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500">
                                  <span>Bill: {record.billNo || 0}</span>
                                  <span>Sub: ₹{record.subTotal.toLocaleString('en-IN')}</span>
                                  {record.igstAmount > 0 && <span>IGST: ₹{record.igstAmount.toLocaleString('en-IN')}</span>}
                                  {record.cgstAmount > 0 && <span>CGST: ₹{record.cgstAmount.toLocaleString('en-IN')}</span>}
                                  {record.sgstAmount > 0 && <span>SGST: ₹{record.sgstAmount.toLocaleString('en-IN')}</span>}
                                  <span className="font-bold text-gray-700">Total: ₹{record.totalAmount.toLocaleString('en-IN')}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${tracking.isPaid ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                {tracking.isPaid ? 'Paid' : 'Pending'}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4 text-gray-400" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-gray-400" />
                              )}
                            </div>
                          </div>

                          {/* Record Content */}
                          {isExpanded && (
                            <div className="p-4">
                              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                  <label className="mb-1 block text-xs font-medium text-gray-700">Received Payment</label>
                                  <input
                                    type="number"
                                    value={tracking.receivedPayment}
                                    onChange={(e) => updateEditorTracking(record.id, 'receivedPayment', e.target.value)}
                                    placeholder="0.00"
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  />
                                </div>

                                <div>
                                  <label className="mb-1 block text-xs font-medium text-gray-700">Payment Date</label>
                                  <input
                                    type="date"
                                    value={tracking.paymentDate}
                                    onChange={(e) => updateEditorTracking(record.id, 'paymentDate', e.target.value)}
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  />
                                </div>

                                <div>
                                  <label className="mb-1 block text-xs font-medium text-gray-700">Payment Mode</label>
                                  <input
                                    type="text"
                                    value={tracking.paymentMode}
                                    onChange={(e) => updateEditorTracking(record.id, 'paymentMode', e.target.value)}
                                    placeholder="Enter Mode (NEFT, CASH, etc.)"
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  />
                                </div>

                                <div>
                                  <label className="mb-1 block text-xs font-medium text-gray-700">Bank Name</label>
                                  <input
                                    type="text"
                                    value={tracking.bankName}
                                    onChange={(e) => updateEditorTracking(record.id, 'bankName', e.target.value)}
                                    placeholder="Enter bank name"
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  />
                                </div>

                                <div>
                                  <label className="mb-1 block text-xs font-medium text-gray-700">TDS Amount</label>
                                  <input
                                    type="number"
                                    value={tracking.tdsAmt}
                                    onChange={(e) => updateEditorTracking(record.id, 'tdsAmt', e.target.value)}
                                    placeholder="0.00"
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  />
                                </div>

                                <div>
                                  <label className="mb-1 block text-xs font-medium text-gray-700">Other Deductions</label>
                                  <input
                                    type="number"
                                    value={tracking.othersDed}
                                    onChange={(e) => updateEditorTracking(record.id, 'othersDed', e.target.value)}
                                    placeholder="0.00"
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  />
                                </div>

                                <div className="md:col-span-2 mt-1">
                                  <label className="flex cursor-pointer items-center justify-between rounded-md border border-gray-200 bg-gray-50 p-3 hover:bg-gray-100 transition-colors">
                                    <span className="text-xs font-medium text-gray-700">PAYMENT STATUS</span>
                                    <div className="flex items-center gap-3">
                                      <span className={`text-xs font-bold uppercase ${tracking.isPaid ? 'text-green-600' : 'text-gray-400'}`}>
                                        PAID
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => updateEditorTracking(record.id, 'isPaid', !tracking.isPaid)}
                                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${tracking.isPaid ? 'bg-blue-600' : 'bg-gray-200'
                                          }`}
                                      >
                                        <span
                                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${tracking.isPaid ? 'translate-x-6' : 'translate-x-1'
                                            }`}
                                        />
                                      </button>
                                    </div>
                                  </label>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-4 border-t px-4 py-4 md:px-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={() => void handleExportCurrentExcel()}
                    disabled={editorRecords.length === 0}
                    className="flex items-center justify-center rounded-md border border-green-200 bg-green-50 px-3 py-2 text-xs font-medium text-green-700 hover:bg-green-100 disabled:opacity-50"
                  >
                    <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" />
                    Excel
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCurrentPdf}
                    disabled={editorRecords.length === 0}
                    className="flex items-center justify-center rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <FileText className="mr-1.5 h-3.5 w-3.5" />
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExportSummaryExcel()}
                    disabled={editorRecords.length === 0}
                    className="flex items-center justify-center rounded-md border border-green-200 bg-green-50 px-3 py-2 text-xs font-medium text-green-700 hover:bg-green-100 disabled:opacity-50"
                  >
                    <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" />
                    Sum Excel
                  </button>
                  <button
                    type="button"
                    onClick={handleExportSummaryPdf}
                    disabled={editorRecords.length === 0}
                    className="flex items-center justify-center rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <FileText className="mr-1.5 h-3.5 w-3.5" />
                    Sum PDF
                  </button>
                </div>

                <div className="flex gap-2 sm:justify-end">
                  <button
                    onClick={closeEditorModal}
                    className="flex-1 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 md:flex-none"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={isEditingSavedCollection ? handleSaveSavedCollection : handleSaveAll}
                    disabled={isEditingSavedCollection ? savingSavedCollection : saving}
                    className="flex-[2] rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 md:flex-none"
                  >
                    {isEditingSavedCollection
                      ? savingSavedCollection ? 'Saving...' : 'Update'
                      : saving ? 'Saving...' : 'Save All'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {deleteTargetCollection && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl">
              <h3 className="text-lg font-semibold text-gray-900">Delete Collection</h3>
              <p className="mt-2 text-sm text-gray-600">
                {`Delete collection for ${deleteTargetCollection.month} ${deleteTargetCollection.year}?`}
              </p>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTargetCollection(null)}
                  disabled={deletingCollectionId === deleteTargetCollection.id}
                  className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirmDeleteCollection()}
                  disabled={deletingCollectionId === deleteTargetCollection.id}
                  className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {deletingCollectionId === deleteTargetCollection.id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
