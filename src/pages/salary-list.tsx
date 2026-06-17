import React, { useEffect, useState, useRef } from "react";
import { Edit2, Trash2, Plus, Search, Eye, Filter, X, Download } from "lucide-react";
import { ProtectedRoute } from "../components/AuthGuard";
import Header from "../components/Header";
import { useAuth } from "../context/auth-context";
import { salaryApi } from "../utils/salary-api";
import { biodataApi } from "../utils/biodata-api";
import { clientCompanyApi } from "../utils/client-company-api";
import { companyApi } from "../utils/company-api";
import type { Salary, QuerySalaryDto } from "../types/salary";
import type { Biodata } from "../types/biodata";
import type { ClientCompany } from "../types/client-company";
import { useRouter } from "next/router";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const SalaryListPage: React.FC = () => {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [salaryList, setSalaryList] = useState<Salary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedArea, setSelectedArea] = useState("");
  const [selectedYear, setSelectedYear] = useState<number | "">("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedClientCompanyId, setSelectedClientCompanyId] = useState("");
  const [areas, setAreas] = useState<string[]>([]);
  const [clientCompanies, setClientCompanies] = useState<ClientCompany[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [salaryToDelete, setSalaryToDelete] = useState<Salary | null>(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const [bulkDeleteType, setBulkDeleteType] = useState<'year' | 'month-year' | null>(null);
  const [deletingBulk, setDeletingBulk] = useState(false);
  const [showFilteredDataPopup, setShowFilteredDataPopup] = useState(false);
  const [filteredDataList, setFilteredDataList] = useState<Salary[]>([]);
  const [loadingFilteredData, setLoadingFilteredData] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const [downloadingSimplePdf, setDownloadingSimplePdf] = useState(false);
  const [downloadingSimpleExcel, setDownloadingSimpleExcel] = useState(false);
  const [downloadingAttendanceMuster, setDownloadingAttendanceMuster] = useState(false);
  const [downloadingAttendanceMusterExcel, setDownloadingAttendanceMusterExcel] = useState(false);
  const [showPaymentDetailsPopup, setShowPaymentDetailsPopup] = useState(false);
  const [paymentBank, setPaymentBank] = useState('SBI');
  const [paymentChequeNo, setPaymentChequeNo] = useState('');
  const [companyAccountNumber, setCompanyAccountNumber] = useState("");
  const filtersRestoredRef = useRef(false);

  const limit = 10;
  
  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => currentYear - i);
  const isAdmin = user?.role?.id === "1";

  const fetchAreas = async () => {
    try {
      const response = await biodataApi.getAll({ page: 1, limit: 10000 });
      const uniqueAreas = Array.from(
        new Set(response.data.map((b: Biodata) => b.area).filter(Boolean))
      ).sort() as string[];
      setAreas(uniqueAreas);
    } catch (err) {
      console.error("Failed to fetch areas:", err);
    }
  };

  useEffect(() => {
    fetchAreas();
    fetchClientCompanies();
    fetchCompanyInfo();
  }, []);

  const fetchClientCompanies = async () => {
    try {
      const response = await clientCompanyApi.getAll({ page: 1, limit: 1000 });
      setClientCompanies(response.data);
    } catch (err) {
      console.error("Failed to fetch client companies:", err);
    }
  };

  const fetchCompanyInfo = async () => {
    try {
      const company = await companyApi.get();
      setCompanyAccountNumber(company?.companyAccountNumber || "");
    } catch (err) {
      console.error("Failed to fetch company info:", err);
    }
  };

  // Check if we should reopen filtered data popup after returning from edit
  // This will be set up after fetchAllFilteredData is defined

  const fetchSalaries = async (page: number = 1) => {
    try {
      setLoading(true);
      setError(null);

      const query: QuerySalaryDto = {
        page,
        limit,
        sortBy: "createdAt",
        sortOrder: "desc",
        ...(searchTerm && { biodataId: searchTerm }),
        ...(selectedArea && { area: selectedArea }),
        ...(selectedYear && { year: Number(selectedYear) }),
        ...(selectedMonth && { month: selectedMonth }),
        ...(selectedClientCompanyId && { clientCompanyId: selectedClientCompanyId }),
      };

      const response = await salaryApi.getAll(query);
      setSalaryList(response.data);
      setTotalRecords(response.total);
      setCurrentPage(page);
    } catch (err) {
      setError("Failed to fetch salary records");
      console.error("Error fetching salaries:", err);
    } finally {
      setLoading(false);
    }
  };

  // Restore filters from sessionStorage on mount ONLY when returning from edit
  useEffect(() => {
    const shouldReopenPopup = sessionStorage.getItem('reopenFilteredPopup') === 'true';
    if (shouldReopenPopup) {
      const savedFiltersStr = sessionStorage.getItem('savedFilters');
      if (savedFiltersStr) {
        try {
          const savedFilters = JSON.parse(savedFiltersStr);
          // Restore filters - this will trigger the fetch useEffect below
          setSelectedArea(savedFilters.selectedArea || '');
          setSelectedYear(savedFilters.selectedYear || '');
          setSelectedMonth(savedFilters.selectedMonth || '');
          setSelectedClientCompanyId(savedFilters.selectedClientCompanyId || '');
          setSearchTerm(savedFilters.searchTerm || '');
          filtersRestoredRef.current = true;
        } catch (err) {
          console.error('Failed to restore filters:', err);
          sessionStorage.removeItem('reopenFilteredPopup');
          sessionStorage.removeItem('savedFilters');
          filtersRestoredRef.current = true;
        }
      } else {
        filtersRestoredRef.current = true;
      }
    } else {
      // No filters to restore, mark as ready immediately
      filtersRestoredRef.current = true;
    }
  }, []); // Run only on mount, before other useEffects

  // Fetch salaries when filters change (but wait for filter restoration if needed)
  useEffect(() => {
    // Only fetch if filters have been restored (or if there's nothing to restore)
    if (filtersRestoredRef.current) {
      fetchSalaries(1);
    }
  }, [selectedArea, selectedYear, selectedMonth, selectedClientCompanyId, searchTerm]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchSalaries(1);
  };

  const handlePageChange = (page: number) => {
    fetchSalaries(page);
  };

  const handleClearFilters = () => {
    // Clear sessionStorage to prevent filters from being restored
    sessionStorage.removeItem('reopenFilteredPopup');
    sessionStorage.removeItem('savedFilters');
    
    setSelectedArea("");
    setSelectedYear("");
    setSelectedMonth("");
    setSelectedClientCompanyId("");
    setSearchTerm("");
    // Refresh the table with cleared filters
    fetchSalaries(1);

    window.location.reload();
  };

  const handleCloseFilteredDataPopup = () => {
    setShowFilteredDataPopup(false);
    window.location.reload();
    // Refresh the table when popup is closed
    fetchSalaries(1);
  };

  // Download filtered data as PDF
  const handleDownloadPDF = () => {
    if (filteredDataList.length === 0) {
      setError("No data to download");
      return;
    }

    try {
      setDownloadingPdf(true);
      setError(null);

      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      
      // Set margins to 30px (approximately 8mm) on all sides
      const margin = 6; // 20px ≈ 6mm
      const pageWidth = doc.internal.pageSize.getWidth();
      const usableWidth = pageWidth - (margin * 2);
      
      // Calculate totals
      let totalAmount = 0;
      let totalAdv = 0;
      let totalMess = 0;
      let totalPTax = 0;
      let totalPF = 0;
      let totalESIC = 0;
      let totalUniform = 0;
      let totalDeduction = 0;
      let totalNetAmount = 0;

      // Prepare table data
      const tableData = filteredDataList.map((salary, index) => {
        // First group = Basic Duty and Basic Amount
        const basicGroup = salary.groups[0];
        // Other groups = Extra Duty and Extra Amount (sum all extra groups)
        const extraGroups = salary.groups.slice(1);
        
        const basicDuty = basicGroup?.days || 0;
        const extraDuty = extraGroups.reduce((sum, group) => sum + (group.days || 0), 0);
        const totalSalary = Math.round(salary.totalSalary || 0);
        const basicAmt = Math.round(basicGroup?.calculatedSalary || 0);
        // Extra Amt = Total Amt - Basic Amt
        const extraAmt = totalSalary - basicAmt;
        const advance = Math.round(salary.advance?.reduce((a, b) => a + b, 0) || 0);
        const mess = Math.round(salary.mess || 0);
        const ptax = Math.round(salary.ptaxTotal || 0);
        const pf = Math.round(salary.pf || 0);
        const esic = Math.round(salary.esic || 0);
        const uniform = Math.round(salary.uniform || 0);
        const totalDed = advance + mess + ptax + pf + esic + uniform;
        const netSalary = Math.round(salary.netSalary || 0);

        // Add to totals
        totalAmount += totalSalary;
        totalAdv += advance;
        totalMess += mess;
        totalPTax += ptax;
        totalPF += pf;
        totalESIC += esic;
        totalUniform += uniform;
        totalDeduction += totalDed;
        totalNetAmount += netSalary;

        // Format name with ESIC/PF and Bank Account Number in parentheses like reference
        const esicNum = salary.biodata?.esic || "0";
        const pfNum = salary.biodata?.pf || "0";
        const accountNo = salary.biodata?.accountNo;
        const nameWithIds = `${salary.biodata?.name || '-'}\n(PF-${pfNum} ESIC-${esicNum}) ${accountNo ? `\nA/C-${accountNo}` : ''}`;
        
        return [
          index + 1,
          nameWithIds,
          salary.biodata?.employeeId || '0',
          `${basicDuty}\n/ ${extraDuty}`,
          `${basicAmt.toLocaleString('en-IN')}\n/ ${extraAmt.toLocaleString('en-IN')}`,
          totalSalary.toLocaleString('en-IN'),
          advance || '0',
          mess || '0',
          ptax || '0',
          `${pf || '0'}\n/ ${esic || '0'}`,
          uniform || '0',
          totalDed.toLocaleString('en-IN'),
          netSalary.toLocaleString('en-IN'),
          '', // Signature column
        ];
      });

      // Get filter info for title
      const filterInfo = [];
      if (selectedArea) filterInfo.push(`Area: ${selectedArea}`);
      if (selectedMonth) filterInfo.push(`Month: ${selectedMonth}`);
      if (selectedYear) filterInfo.push(`Year: ${selectedYear}`);
      if (searchTerm) filterInfo.push(`Search: ${searchTerm}`);

      const monthName = selectedMonth || new Date().toLocaleDateString('en-IN', { month: 'long' });
      const year = selectedYear || new Date().getFullYear();
      const areaName = selectedArea ? ` - ${selectedArea}` : '';
      const title = `Salary for ${monthName} - ${year}${areaName}`;
      const companyName = "INDUSTRIAL SECURITY BUREAU";
      const companyAddress = " 15 To 17, 2ND FLOOR, KUNTI SHOPPING CENTER, DEEPA COMPLEX, ADAJAN ROAD, SURAT - 9, GUJARAT";

      // Function to draw header on all pages
      // Returns the Y position after the header
      const drawHeader = () => {
        let yPos = margin + 3;
        
        // Add title - centered, 12px (≈9pt), semibold
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        const titleWidth = doc.getTextWidth(title);
        doc.text(title, margin + (usableWidth - titleWidth) / 2, yPos);
        yPos += 5; // Spacing between title and company details

        // Add company name and address - one line, 14px (≈10.5pt)
        // Company name: semibold, Company address: regular
        doc.setFontSize(10.5);
        
        // Calculate widths for centering
        doc.setFont('helvetica', 'bold');
        const companyNameWidth = doc.getTextWidth(companyName);
        doc.setFont('helvetica', 'normal');
        const companyAddressWidth = doc.getTextWidth(companyAddress);
        const totalCompanyWidth = companyNameWidth + companyAddressWidth;
        
        // Draw company name (semibold) and address (regular) on same line, centered
        const startX = margin + (usableWidth - totalCompanyWidth) / 2;
        doc.setFont('helvetica', 'bold');
        doc.text(companyName, startX, yPos);
        doc.setFont('helvetica', 'normal');
        doc.text(companyAddress, startX + companyNameWidth, yPos);
        
        // Return the Y position after company details (add font height ≈4mm)
        return yPos + 4;
      };

      // Draw header on first page and get the end position
      const headerEndY = drawHeader();
      
      // 8px spacing = approximately 2.1mm (1px ≈ 0.264583mm)
      const spaceAfterHeader = 2.1;
      const tableStartY = headerEndY + spaceAfterHeader;

      // Calculate column widths to fit within usable width
      // Total columns: 14 (No, Name, Ticket, Basic Duty, Basic Amt, Total Amt, Adv, Mess, P Tax, PF/ESIC, Uni, Total Ded, NET, Signature)
      // Distribute width proportionally, ensuring all fields are visible
      const totalColumns = 14;
      const baseWidth = usableWidth / totalColumns;
      
      // Add table with margins - supports multiple pages automatically
      // Start table with 8px (2.1mm) space after company details
      autoTable(doc, {
        startY: tableStartY,
        margin: { left: margin, right: margin, top: tableStartY, bottom: margin }, // Top margin matches startY
        head: [[
          'No',
          'Name /ESIC NO / PF NO',
          'Ticket No',
          'Basic Duty /Extra Duty',
          'Basic Amt /Extra Amnt',
          'Total Amt',
          'Adv',
          'Mess',
          'P Tax',
          'PF / ESIC',
          'Uni',
          'Total Ded',
          'NET',
          'Employee Signature'
        ]],
        body: tableData,
        theme: 'grid',
        showHead: 'everyPage', // Show header on every page
        headStyles: {
          fillColor: [255, 255, 255], // White background
          textColor: [0, 0, 0], // Black text
          fontStyle: 'bold',
          fontSize: 11, // 14px (≈10pt)
          lineColor: [0, 0, 0], // Black borders
          lineWidth: 0.3,
          cellPadding: { top: 2.65, bottom: 2.65, left: 1.5, right: 1.5 }, // 10px top/bottom
          halign: 'center', // Center all header text by default
        },
        bodyStyles: {
          fontSize: 11, // 14px (≈10pt)
          textColor: [0, 0, 0], // Black text
          lineColor: [0, 0, 0], // Black borders
          lineWidth: 0.1, // Thin border for body
          cellPadding: { top: 2.65, bottom: 2.65, left: 1.5, right: 1.5 }, // 10px top/bottom
          halign: 'center', // Center all body text by default
        },
        columnStyles: {
          0: { cellWidth: baseWidth * 0.5, halign: 'center' }, // No - center
          1: { cellWidth: baseWidth * 1.8, halign: 'left', fontSize: 9 }, // Name /ESIC NO / PF NO - left align, 12px (≈9pt)
          2: { cellWidth: baseWidth * 0.8, halign: 'center' }, // Ticket No - center
          3: { cellWidth: baseWidth * 0.9, halign: 'center' }, // Basic Duty /Extra Duty - center
          4: { cellWidth: baseWidth * 1.0, halign: 'center' }, // Basic Amt /Extra Amnt - center
          5: { cellWidth: baseWidth * 1.0, halign: 'center' }, // Total Amt - center
          6: { cellWidth: baseWidth * 0.8, halign: 'center' }, // Adv - center
          7: { cellWidth: baseWidth * 0.8, halign: 'center' }, // Mess - center
          8: { cellWidth: baseWidth * 0.8, halign: 'center' }, // P Tax - center
          9: { cellWidth: baseWidth * 0.95, halign: 'center' }, // PF / ESIC - center
          10: { cellWidth: baseWidth * 0.9, halign: 'center' }, // Uni - center
          11: { cellWidth: baseWidth * 0.9, halign: 'center' }, // Total Ded - center
          12: { cellWidth: baseWidth * 1.1, halign: 'center' }, // NET - center
          13: { cellWidth: baseWidth * 1.75, halign: 'center' }, // Emp..Signature.. - center
        },
        styles: {
          cellPadding: { top: 2.65, bottom: 2.65, left: 1.5, right: 1.5 }, // 10px top/bottom (≈2.65mm), 1.5mm left/right
          overflow: 'linebreak',
          lineColor: [0, 0, 0], // Black borders
          lineWidth: 0.1, // Thin border for body cells
        },
        didDrawPage: () => {
          // Draw header on every page
          drawHeader();
        },
        didDrawCell: (data: any) => {
          // Support multi-line text in cells
          if (data.cell.text && Array.isArray(data.cell.text)) {
            // Already handled by autoTable
          }
        },
      });

      // Get the final Y position after the table (on the last page)
      const finalY = (doc as any).lastAutoTable.finalY || 100;
      const pageHeight = doc.internal.pageSize.getHeight();
      
      // Consistent spacing above and below totals box (must be exactly the same)
      // 16px = 16 * 0.264583mm ≈ 4.23mm
      const topSpacing = 6; // Spacing above the box (16px - table bottom space)
      const bottomSpacing = 5; // Spacing below the box
      
      // Add totals section - box format with titles on left and values on right
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal'); // Normal font weight
      
      // Totals data with labels and values
      const totals = [
        { label: 'Salary Total Amount', value: totalAmount.toLocaleString('en-IN') },
        { label: 'Advance Total Amount', value: totalAdv.toLocaleString('en-IN') },
        { label: 'Mess Total Amount', value: totalMess.toLocaleString('en-IN') },
        { label: 'P Tax Total Amount', value: totalPTax.toLocaleString('en-IN') },
        { label: 'PF Total Amount', value: totalPF.toLocaleString('en-IN') },
        { label: 'Esic Total Amount', value: totalESIC.toLocaleString('en-IN') },
        { label: 'Uniform Total Amount', value: totalUniform.toLocaleString('en-IN') },
        { label: 'Deduction Total Amount', value: totalDeduction.toLocaleString('en-IN') },
        { label: 'Net Total Amount', value: totalNetAmount.toLocaleString('en-IN') },
      ];

      // Calculate box dimensions
      // 16px = 16 * 0.264583mm ≈ 4.23mm
      const lineHeight = 10; // Cell height (same for all rows)
      const horizontalPadding = 3; // Only horizontal padding (left/right)
      // No vertical padding - all rows have same height
      const boxHeight = totals.length * lineHeight;
      // 250px = 250 * 0.264583mm ≈ 66.15mm
      const boxWidth = 90; 
      const boxStartX = margin + (usableWidth - boxWidth) / 2;
      
      // Calculate starting Y position with top spacing
      let currentY = finalY + topSpacing;
      const totalsHeight = boxHeight + topSpacing + bottomSpacing;
      
      // If totals don't fit on current page, add a new page
      if (currentY + totalsHeight > pageHeight - margin) {
        doc.addPage();
        const newHeaderEndY = drawHeader(); // Draw header on new page and get end position
        currentY = newHeaderEndY + spaceAfterHeader + topSpacing; // Start after header with top spacing
      }
      
      const boxStartY = currentY;
      
      // Helper function to draw totals box with cell borders
      const drawTotalsBox = (startX: number, startY: number, width: number) => {
        // Draw outer box border
        doc.setDrawColor(0, 0, 0); // Black border
        doc.setLineWidth(0.5);
        doc.rect(startX, startY, width, boxHeight);
        
        // Draw totals inside box with cell borders and proper vertical alignment
        totals.forEach((total, index) => {
          // Calculate cell top - no padding, all rows start at same intervals
          const cellTop = startY + (index * lineHeight);
          // Calculate cell center for vertical centering (no extra offset)
          const cellCenter = cellTop + (lineHeight / 2) + 1.5; // Center of cell (adjusted for text baseline)
          
          // Left side - label (vertically centered, horizontal padding only)
          doc.text(total.label, startX + horizontalPadding, cellCenter);
          
          // Right side - value (right aligned, vertically centered, horizontal padding only)
          const valueX = startX + width - horizontalPadding;
          const valueWidth = doc.getTextWidth(total.value);
          doc.text(total.value, valueX - valueWidth, cellCenter);
          
          // Draw horizontal line (bottom border of cell) - except for last row
          if (index < totals.length - 1) {
            const lineY = cellTop + lineHeight;
            doc.line(startX, lineY, startX + width, lineY);
          }
        });
      };
      
      // Draw totals box with cell borders
      drawTotalsBox(boxStartX, boxStartY, boxWidth);
      
      // Update currentY with bottom spacing (exactly same as top spacing)
      currentY = boxStartY + boxHeight + bottomSpacing;

      // Generate filename
      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `salary-report-${dateStr}.pdf`;

      // Save PDF using Blob + temporary link (works reliably on repeat)
      const pdfBlob = doc.output('blob');
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setSuccess("PDF downloaded successfully");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError("Failed to download PDF");
      console.error("Error downloading PDF:", err);
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Convert number to words in Indian format
  const numberToWords = (num: number): string => {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
      'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    
    const convertHundreds = (n: number): string => {
      let result = '';
      if (n >= 100) {
        result += ones[Math.floor(n / 100)] + ' Hundred ';
        n %= 100;
      }
      if (n >= 20) {
        result += tens[Math.floor(n / 10)] + ' ';
        n %= 10;
      }
      if (n > 0) {
        result += ones[n] + ' ';
      }
      return result.trim();
    };
    
    if (num === 0) return 'Zero';
    
    let words = '';
    const crore = Math.floor(num / 10000000);
    if (crore > 0) {
      words += convertHundreds(crore) + ' Crore ';
      num %= 10000000;
    }
    
    const lakh = Math.floor(num / 100000);
    if (lakh > 0) {
      words += convertHundreds(lakh) + ' Lakh ';
      num %= 100000;
    }
    
    const thousand = Math.floor(num / 1000);
    if (thousand > 0) {
      words += convertHundreds(thousand) + ' Thousand ';
      num %= 1000;
    }
    
    if (num > 0) {
      words += convertHundreds(num);
    }
    
    return words.trim() + ' Only';
  };

  // Helper function to get days in month
  const getDaysInMonth = (month: string, year?: number): number => {
    const monthIndex = MONTHS.indexOf(month);
    if (monthIndex === -1) return 31;
    const currentYear = year || new Date().getFullYear();
    return new Date(currentYear, monthIndex + 1, 0).getDate();
  };

  const downloadExcelTable = async (
    headers: string[],
    rows: Array<Array<string | number>>,
    filename: string,
    sheetName: string
  ) => {
    const XLSX = await import("xlsx");
    const data = headers.length > 0 ? [headers, ...rows] : rows;
    const worksheet = XLSX.utils.aoa_to_sheet(data);

    const colCount = data.reduce((max, row) => Math.max(max, row.length), 0);
    worksheet["!cols"] = Array.from({ length: colCount }, (_, colIndex) => {
      const maxCellLength = data.reduce((max, row) => {
        const cellValue = row[colIndex];
        const cellText = cellValue === undefined || cellValue === null ? "" : String(cellValue);
        return Math.max(max, cellText.length);
      }, 0);

      return { wch: Math.min(Math.max(maxCellLength + 2, 6), 60) };
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, filename, { compression: true });
  };

  const handleDownloadExcel = async () => {
    if (filteredDataList.length === 0) {
      setError("No data to download");
      return;
    }

    try {
      setDownloadingExcel(true);
      setError(null);

      let totalAmount = 0;
      let totalAdv = 0;
      let totalMess = 0;
      let totalPTax = 0;
      let totalPF = 0;
      let totalESIC = 0;
      let totalUniform = 0;
      let totalDeduction = 0;
      let totalNetAmount = 0;

      const rows = filteredDataList.map((salary, index) => {
        const basicGroup = salary.groups[0];
        const extraGroups = salary.groups.slice(1);

        const basicDuty = basicGroup?.days || 0;
        const extraDuty = extraGroups.reduce((sum, group) => sum + (group.days || 0), 0);
        const totalSalary = Math.round(salary.totalSalary || 0);
        const basicAmt = Math.round(basicGroup?.calculatedSalary || 0);
        const extraAmt = totalSalary - basicAmt;
        const advance = Math.round(salary.advance?.reduce((a, b) => a + b, 0) || 0);
        const mess = Math.round(salary.mess || 0);
        const ptax = Math.round(salary.ptaxTotal || 0);
        const pf = Math.round(salary.pf || 0);
        const esic = Math.round(salary.esic || 0);
        const uniform = Math.round(salary.uniform || 0);
        const totalDed = advance + mess + ptax + pf + esic + uniform;
        const netSalary = Math.round(salary.netSalary || 0);

        totalAmount += totalSalary;
        totalAdv += advance;
        totalMess += mess;
        totalPTax += ptax;
        totalPF += pf;
        totalESIC += esic;
        totalUniform += uniform;
        totalDeduction += totalDed;
        totalNetAmount += netSalary;

        return [
          index + 1,
          salary.biodata?.name || "-",
          salary.biodata?.employeeId || "0",
          salary.biodata?.pf || "0",
          salary.biodata?.esic || "0",
          salary.biodata?.accountNo || "",
          basicDuty,
          extraDuty,
          basicAmt,
          extraAmt,
          totalSalary,
          advance,
          mess,
          ptax,
          pf,
          esic,
          uniform,
          totalDed,
          netSalary,
          salary.month || selectedMonth || "",
          salary.year || selectedYear || "",
        ];
      });

      rows.push([
        "",
        "TOTAL",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        totalAmount,
        totalAdv,
        totalMess,
        totalPTax,
        totalPF,
        totalESIC,
        totalUniform,
        totalDeduction,
        totalNetAmount,
        "",
        "",
      ]);

      await downloadExcelTable(
        [
          "No",
          "Name",
          "Ticket No",
          "PF No",
          "ESIC No",
          "Account No",
          "Basic Duty",
          "Extra Duty",
          "Basic Amt",
          "Extra Amt",
          "Total Amt",
          "Adv",
          "Mess",
          "P Tax",
          "PF",
          "ESIC",
          "Uni",
          "Total Ded",
          "NET Amt",
          "Month",
          "Year",
        ],
        rows,
        `salary-report-${new Date().toISOString().split("T")[0]}.xlsx`,
        "Salary Report"
      );

      setSuccess("Excel downloaded successfully");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError("Failed to download Excel");
      console.error("Error downloading Excel:", err);
    } finally {
      setDownloadingExcel(false);
    }
  };

  // Download Attendance Muster PDF
  const handleDownloadAttendanceMuster = () => {
    if (filteredDataList.length === 0) {
      setError("No data to download");
      return;
    }

    if (!selectedClientCompanyId) {
      setError("Please select a client company to generate attendance muster");
      return;
    }

    try {
      setDownloadingAttendanceMuster(true);
      setError(null);

      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      
      const margin = 6;
      const pageWidth = doc.internal.pageSize.getWidth();
      const usableWidth = pageWidth - (margin * 2);
      const pageHeight = doc.internal.pageSize.getHeight();

      // Filter by selected company
      const companyFilteredData = filteredDataList.filter((salary) => {
        return salary.groups.some((group) => 
          group.clientCompanyId.toString() === selectedClientCompanyId
        );
      });

      if (companyFilteredData.length === 0) {
        setError("No records found for the selected company");
        return;
      }

      // Get company name (this is the unit)
      const company = clientCompanies.find((c) => c.id.toString() === selectedClientCompanyId);
      const companyName = company?.clientCompanyName || "Unknown Company";

      const monthName = selectedMonth || new Date().toLocaleDateString('en-IN', { month: 'long' });
      const year = selectedYear || new Date().getFullYear();
      const monthIndex = MONTHS.indexOf(monthName);
      const prevMonthIndex = monthIndex === 0 ? 11 : monthIndex - 1;
      const prevMonthName = MONTHS[prevMonthIndex] || '';
      const prevMonthYear = monthIndex === 0 ? Number(year) - 1 : Number(year);
      
      // Check if custom date range is enabled for this company
      const useCustomDateRange = company?.enableCustomDateRange && 
                                  company?.previousMonthDay !== undefined && 
                                  company?.currentMonthDay !== undefined;
      
      // Generate date range
      let dateRange: Array<{ day: number; monthName: string; monthYear: number }> = [];
      let totalDaysInRange = 31;
      
      if (useCustomDateRange && company && company.previousMonthDay !== undefined && company.currentMonthDay !== undefined) {
        const prevMonthDaysInMonth = getDaysInMonth(prevMonthName, prevMonthYear);
        
        // Add days from previous month (e.g., 26-31 of December)
        for (let day = company.previousMonthDay; day <= prevMonthDaysInMonth; day++) {
          dateRange.push({ day, monthName: prevMonthName, monthYear: prevMonthYear });
        }
        
        // Add days from current month (e.g., 1-25 of January)
        for (let day = 1; day <= company.currentMonthDay; day++) {
          dateRange.push({ day, monthName, monthYear: Number(year) });
        }
        
        totalDaysInRange = dateRange.length;
      } else {
        // Default: use current month's days
        const daysInMonth = selectedMonth ? getDaysInMonth(selectedMonth, Number(year)) : 31;
        for (let day = 1; day <= daysInMonth; day++) {
          dateRange.push({ day, monthName, monthYear: Number(year) });
        }
        totalDaysInRange = daysInMonth;
      }

      // Prepare data - group by employee and company group
      const attendanceData: Array<{
        name: string;
        fatherName: string;
        designation: string;
        daysPresent: number[];
        extraDutiesDays: number[];
        extraDuties: number;
        totalDuties: number;
      }> = [];

      companyFilteredData.forEach((salary) => {
        salary.groups.forEach((group) => {
          if (group.clientCompanyId.toString() === selectedClientCompanyId) {
            const daysPresent = group.daysPresent || [];
            const extraDutiesDays = group.extraDutiesDays || [];
            const extraDuties = extraDutiesDays.length || group.extraDuties || 0;
            const totalDuties = daysPresent.length + extraDuties;

            attendanceData.push({
              name: salary.biodata?.name || salary.biodataId || '-',
              fatherName: salary.biodata?.fathersName || '-',
              designation: group.designation || '-',
              daysPresent,
              extraDutiesDays,
              extraDuties,
              totalDuties,
            });
          }
        });
      });

      // Draw header - Unit, ATTENDANCE MUSTER, Month all on one line
      const drawHeader = () => {
        let yPos = margin + 3;
        
        // Company name first (centered)
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text("Industrial Security Bureau-1", margin + (usableWidth - doc.getTextWidth("Industrial Security Bureau-1")) / 2, yPos);
        yPos += 8;
        
        // One line: Unit (left), ATTENDANCE MUSTER (center), Month (right)
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        
        // Left side: Unit: [company name]
        const unitLabel = 'Unit:';
        const unitValue = companyName;
        doc.text(unitLabel, margin, yPos);
        doc.setFont('helvetica', 'bold');
        doc.text(unitValue, margin + doc.getTextWidth(unitLabel) + 2, yPos);
        
        // Center: ATTENDANCE MUSTER
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        const attendanceMusterText = 'ATTENDANCE MUSTER';
        const attendanceMusterWidth = doc.getTextWidth(attendanceMusterText);
        doc.text(attendanceMusterText, margin + (usableWidth - attendanceMusterWidth) / 2, yPos);
        
        // Right side: Month
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        const monthLabel = 'Month:';
        const monthValue = `${monthName} ${year}`; // apply right margin to month value
        
        const monthLabelWidth = doc.getTextWidth(monthLabel);
        const monthValueWidth = doc.getTextWidth(monthValue);
        const totalRightWidth = monthLabelWidth + monthValueWidth;
        
        let rightX = pageWidth - margin - totalRightWidth - 5;
        
        doc.text(monthLabel, rightX, yPos);
        rightX += monthLabelWidth + 2;
        doc.setFont('helvetica', 'bold');
        doc.text(monthValue, rightX, yPos);
        
        return yPos;
      };

      const headerEndY = drawHeader();
      const tableStartY = headerEndY + 3;

      // Calculate column widths
      const srNoWidth = 8;
      const nameWidth = 30;
      const fatherNameWidth = 30;
      const designWidth = 15;
      const dayColumnWidth = (usableWidth - srNoWidth - nameWidth - fatherNameWidth - designWidth - 15) / (totalDaysInRange + 3); // date range days + 3 summary columns
      const summaryWidth = dayColumnWidth * 1.8;

      // Table headers with month labels
      const dayHeaders: string[] = [];
      if (useCustomDateRange && company) {
        // Group by month for header
        let currentHeaderMonth = '';
        dateRange.forEach(({ day, monthName }) => {
          if (monthName !== currentHeaderMonth) {
            currentHeaderMonth = monthName;
            dayHeaders.push(`${monthName.substring(0, 3)}-${day}`);
          } else {
            dayHeaders.push(day.toString());
          }
        });
      } else {
        // Default: just show day numbers
        dayHeaders.push(...dateRange.map(d => d.day.toString()));
      }

      const headers = [
        'Sr. No.',
        'Name',
        "Father's Name",
        'Designation',
        ...dayHeaders,
        'Day Present',
        'Extra Duties',
        'Total Duties'
      ];

      // Prepare table body
      const tableBody = attendanceData.map((row, index) => {
        const rowData: any[] = [
          index + 1,
          row.name,
          row.fatherName,
          row.designation,
        ];

        // Add attendance for each day in the date range
        dateRange.forEach(({ day }) => {
          const isExtra = row.extraDutiesDays.includes(day);
          const isPresent = row.daysPresent.includes(day);

          if (isExtra && isPresent) {
            rowData.push('PP');
          } else if (isExtra || isPresent) {
            rowData.push('P');
          } else {
            rowData.push('');
          }
        });

        // Add summary columns
        rowData.push(row.daysPresent.length);
        rowData.push(row.extraDuties);
        rowData.push(row.totalDuties);

        return rowData;
      });

      // Calculate totals by designation
      const totalsByDesignation: Record<string, { dayPresent: number; extraDuties: number; totalDuties: number }> = {};
      attendanceData.forEach((row) => {
        if (!totalsByDesignation[row.designation]) {
          totalsByDesignation[row.designation] = { dayPresent: 0, extraDuties: 0, totalDuties: 0 };
        }
        const totals = totalsByDesignation[row.designation];
        if (totals) {
          totals.dayPresent += row.daysPresent.length;
          totals.extraDuties += row.extraDutiesDays.length || row.extraDuties;
          totals.totalDuties += row.totalDuties;
        }
      });

      // Add totals row
      const grandTotal = {
        dayPresent: attendanceData.reduce((sum, row) => sum + row.daysPresent.length, 0),
        extraDuties: attendanceData.reduce((sum, row) => sum + row.extraDuties, 0),
        totalDuties: attendanceData.reduce((sum, row) => sum + row.totalDuties, 0),
      };

      // Create table with consistent margins on all sides
      autoTable(doc, {
        startY: tableStartY,
        margin: { left: margin, right: margin, top: margin, bottom: margin },
        head: [headers],
        body: tableBody,
        theme: 'grid',
        showHead: 'everyPage',
        headStyles: {
          fillColor: [255, 255, 255],
          textColor: [0, 0, 0],
          fontStyle: 'bold',
          fontSize: 6,
          lineColor: [0, 0, 0],
          lineWidth: 0.3,
          cellPadding: { top: 1.5, bottom: 1.5, left: 0.5, right: 0.5 },
          halign: 'center',
        },
        bodyStyles: {
          fontSize: 8,
          textColor: [0, 0, 0],
          lineColor: [0, 0, 0],
          lineWidth: 0.1,
          cellPadding: { top: 1.5, bottom: 1.5, left: 0.5, right: 0.5 },
          halign: 'center',
        },
        columnStyles: {
          0: { cellWidth: srNoWidth, halign: 'center' },
          1: { cellWidth: nameWidth, halign: 'left', fontSize: 8 },
          2: { cellWidth: fatherNameWidth, halign: 'left', fontSize: 8 },
          3: { cellWidth: designWidth, halign: 'center', fontSize: 8 },
          ...Object.fromEntries(
            Array.from({ length: totalDaysInRange }, (_, i) => [i + 4, { cellWidth: dayColumnWidth, halign: 'center', fontSize: 8 }])
          ),
          [4 + totalDaysInRange]: { cellWidth: summaryWidth, halign: 'center' },
          [5 + totalDaysInRange]: { cellWidth: summaryWidth, halign: 'center' },
          [6 + totalDaysInRange]: { cellWidth: summaryWidth, halign: 'center' },
        },
        styles: {
          overflow: 'linebreak',
          lineColor: [0, 0, 0],
          lineWidth: 0.1,
        },
        didDrawPage: () => {
          drawHeader();
        },
      });

      // Add totals section
      const finalY = (doc as any).lastAutoTable.finalY || tableStartY;
      let currentY = finalY + 5;

      if (currentY + 30 > pageHeight - margin) {
        doc.addPage();
        const newHeaderEndY = drawHeader();
        currentY = newHeaderEndY + 5;
      }

      // Totals by designation
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Totals by Designation:', margin, currentY);
      currentY += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      Object.entries(totalsByDesignation).forEach(([designation, totals]) => {
        if (totals && totals.totalDuties !== undefined && totals.dayPresent !== undefined && totals.extraDuties !== undefined) {
          doc.text(`${designation} Total: ${totals.totalDuties} (Day Present: ${totals.dayPresent}, Extra Duties: ${totals.extraDuties})`, margin + 5, currentY);
          currentY += 4;
        }
      });

      // Grand total
      currentY += 2;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(`Grand Total: ${grandTotal.totalDuties} (Day Present: ${grandTotal.dayPresent}, Extra Duties: ${grandTotal.extraDuties})`, margin, currentY);

      // Generate filename
      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `attendance-muster-${companyName.replace(/\s+/g, '-')}-${monthName}-${year}-${dateStr}.pdf`;

      // Save PDF
      const pdfBlob = doc.output('blob');
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setSuccess("Attendance Muster PDF downloaded successfully");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError("Failed to download Attendance Muster PDF");
      console.error("Error downloading Attendance Muster PDF:", err);
    } finally {
      setDownloadingAttendanceMuster(false);
    }
  };

  const handleDownloadAttendanceMusterExcel = async () => {
    if (filteredDataList.length === 0) {
      setError("No data to download");
      return;
    }

    if (!selectedClientCompanyId) {
      setError("Please select a client company to generate attendance muster");
      return;
    }

    try {
      setDownloadingAttendanceMusterExcel(true);
      setError(null);

      const companyFilteredData = filteredDataList.filter((salary) =>
        salary.groups.some((group) => group.clientCompanyId.toString() === selectedClientCompanyId)
      );

      if (companyFilteredData.length === 0) {
        setError("No records found for the selected company");
        return;
      }

      const company = clientCompanies.find((c) => c.id.toString() === selectedClientCompanyId);
      const companyName = company?.clientCompanyName || "Unknown Company";
      const monthName = selectedMonth || new Date().toLocaleDateString("en-IN", { month: "long" });
      const year = selectedYear || new Date().getFullYear();

      const rows: Array<Array<string | number>> = [];

      companyFilteredData.forEach((salary) => {
        salary.groups.forEach((group) => {
          if (group.clientCompanyId.toString() !== selectedClientCompanyId) {
            return;
          }

          const daysPresent = group.daysPresent || [];
          const extraDutiesDays = group.extraDutiesDays || [];
          const extraDuties = extraDutiesDays.length || group.extraDuties || 0;
          const totalDuties = daysPresent.length + extraDuties;

          rows.push([
            rows.length + 1,
            salary.biodata?.name || salary.biodataId || "-",
            salary.biodata?.employeeId || "",
            salary.biodata?.fathersName || "-",
            group.designation || "-",
            daysPresent.join(", "),
            extraDutiesDays.join(", "),
            daysPresent.length,
            extraDuties,
            totalDuties,
            monthName,
            year,
          ]);
        });
      });

      await downloadExcelTable(
        [
          "No",
          "Name",
          "Ticket No",
          "Father Name",
          "Designation",
          "Days Present",
          "Extra Duty Days",
          "Day Present Count",
          "Extra Duties",
          "Total Duties",
          "Month",
          "Year",
        ],
        rows,
        `attendance-muster-${companyName.replace(/\s+/g, "-")}-${monthName}-${year}-${new Date()
          .toISOString()
          .split("T")[0]}.xlsx`,
        "Attendance Muster"
      );

      setSuccess("Attendance Muster Excel downloaded successfully");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError("Failed to download Attendance Muster Excel");
      console.error("Error downloading Attendance Muster Excel:", err);
    } finally {
      setDownloadingAttendanceMusterExcel(false);
    }
  };

  // Download simple PDF with SL No., Account Number, Name, Amount
  const handleDownloadSimplePDF = () => {
    // Frontend-side filter: only include employees with a valid account number
    const pdfData = filteredDataList.filter(
      (salary) => salary.biodata?.accountNo && salary.biodata.accountNo.toString().trim() !== ""
    );

    if (pdfData.length === 0) {
      // Show lightweight feedback instead of global error banner under the modal
      window.alert("No salary records with a valid account number found for the current filters.");
      return;
    }
  
    try {
      setDownloadingSimplePdf(true);
      setError(null);
  
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  
      // Margins and layout
      const margin = 8;
      const pageWidth = doc.internal.pageSize.getWidth();
      const usableWidth = pageWidth - margin * 2;
  
      // Title, Month, Header
      const monthName = selectedMonth || new Date().toLocaleDateString('en-IN', { month: 'long' });
      const year = selectedYear || new Date().getFullYear();
      const areaName = selectedArea ? ` - ${selectedArea}` : '';
      const title = `Salary for ${monthName} - ${year}${areaName}`;
      const companyInfo = "INDUSTRIAL SECURITY BUREAU • E.Mail: isbsurat1@gmail.com • Mob: 8200662524";
  
      // Draw header function
      const drawHeader = () => {
        let y = margin + 3;
  
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        const titleWidth = doc.getTextWidth(title);
        doc.text(title, margin + (usableWidth - titleWidth) / 2, y);
        y += 5;
  
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10.5);
        const compWidth = doc.getTextWidth(companyInfo);
        doc.text(companyInfo, margin + (usableWidth - compWidth) / 2, y);
  
        return y + 4;
      };
  
      const headerEndY = drawHeader();
      const tableStartY = headerEndY + 2.1;
  
      // Total salary calculation (only for entries with valid account numbers)
      const totalAmount = pdfData.reduce(
        (sum, s) => sum + Math.round(s.netSalary || 0),
        0
      );
  
      // Table Data
      const tableData = pdfData.map((salary, index) => {
        return [
          index + 1,
          salary.biodata?.accountNo || "-",
          salary.biodata?.name || salary.biodataId || "-",
          Math.round(salary.netSalary || 0).toLocaleString("en-IN")
        ];
      });
  
      // Table
      autoTable(doc, {
        startY: tableStartY,
        margin: { left: margin, right: margin, top: tableStartY, bottom: margin },
        head: [["SL No.", "Account Number", "Name", "Amount"]],
        body: tableData,
        theme: "grid",
        showHead: "everyPage",
  
        headStyles: {
          fillColor: [255, 255, 255],
          textColor: [0, 0, 0],
          fontStyle: "bold",
          fontSize: 12,
          lineColor: [0, 0, 0],
          lineWidth: 0.5,
          halign: "center",
          cellPadding: { top: 2.5, bottom: 2.5, left: 2, right: 2 }
        },
  
        bodyStyles: {
          fontSize: 11,
          textColor: [0, 0, 0],
          lineColor: [0, 0, 0],
          lineWidth: 0.1,
          halign: "center",
          cellPadding: { top: 2, bottom: 2, left: 5, right: 5 }
        },
  
        columnStyles: {
          0: { cellWidth: usableWidth * 0.10, halign: "center" },
          1: { cellWidth: usableWidth * 0.25, halign: "center" },
          2: { cellWidth: usableWidth * 0.40, halign: "left" },
          3: { cellWidth: usableWidth * 0.25, halign: "right" }
        },
  
        styles: {
          overflow: "linebreak",
          lineColor: [0, 0, 0],
          lineWidth: 0.1
        },
  
        didDrawPage: () => {
          drawHeader();
        }
      });
  
      const finalY = (doc as any).lastAutoTable.finalY || tableStartY;
      const pageHeight = doc.internal.pageSize.getHeight();
  
      const amountInWords = numberToWords(totalAmount);
      const downloadDate = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      });
  
      const row1 = `Total: ${totalAmount.toLocaleString("en-IN")}`;
      const row2 = `In Words : ${amountInWords}`;
      const row3 = `Paid by ${paymentBank} Cheque No. ${paymentChequeNo || "N/A"}, Date: ${downloadDate}`;
  
      let boxX = margin;
      let boxY = finalY + 10;
      const boxW = usableWidth;
      const rowH = 10;
      const boxH = rowH * 3;
  
      // Move to next page if needed
      if (boxY + boxH > pageHeight - margin) {
        doc.addPage();
        const hY = drawHeader();
        boxY = hY + 5;
      }

     
      
  
      // Draw outer border
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.3);
      doc.rect(boxX, boxY, boxW, boxH);
  
      // Horizontal separators
      doc.line(boxX, boxY + rowH, boxX + boxW, boxY + rowH);
      doc.line(boxX, boxY + rowH * 2, boxX + boxW, boxY + rowH * 2);
  
      // Center text helper
      const centerText = (text: string, rowTopY: number) => {
        const fontSize = 11;
      
        doc.setFontSize(fontSize);
        const textWidth = doc.getTextWidth(text);
      
        const x = boxX + boxW / 2 - textWidth / 2;
      
        const y = rowTopY + rowH / 2 + 1.5;
      
        doc.text(text, x, y);
      };
  
      doc.setFont("helvetica", "bold");
      centerText(row1, boxY);
  
      doc.setFont("helvetica", "normal");
      centerText(row2, boxY + rowH);
      centerText(row3, boxY + rowH * 2);
  
      // -------------------------------------
  
      const filename = `salary-simple-${new Date().toISOString().split("T")[0]}.pdf`;
  
      const pdfBlob = doc.output("blob");
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
  
      setSuccess("Simple PDF downloaded successfully");
      setTimeout(() => setSuccess(null), 3000);
  
    } catch (err) {
      setError("Failed to download simple PDF");
      console.error("Error downloading simple PDF:", err);
    } finally {
      setDownloadingSimplePdf(false);
    }
  };
  
  const handleDownloadSimpleExcel = async () => {
    const excelData = filteredDataList;

    if (excelData.length === 0) {
      window.alert("No salary records found for the current filters.");
      return;
    }

    try {
      setDownloadingSimpleExcel(true);
      setError(null);

      const now = new Date();
      const generatedDate = now.toISOString().slice(0, 10);
      const salaryMonthYearLabel = `SALARY ${new Intl.DateTimeFormat("en-US", {
        month: "short",
      })
        .format(now)
        .toUpperCase()} ${now.getFullYear()}`;

      const rows: Array<Array<string | number>> = excelData.map((salary) => {
        const biodataAccountNo = salary.biodata?.accountNo?.toString().trim() || "";
        const biodataBankName = salary.biodata?.bankName ?? "";
        const paymentMode =
          salary.biodata?.method ||
          (biodataBankName.toLowerCase().includes("sbi") ? "NEFT" : "DCR");
        const biodataName =
          salary.biodata?.accountHolderName ??
          salary.biodata?.name ??
          salary.biodataId ??
          "-";
        const biodataIfscCode = salary.biodata?.ifscCode ?? "";
        const bankAddress = salary.biodata?.bankAddress ?? "";

        return [
          paymentMode,
          Math.round(salary.netSalary || 0),
          generatedDate,
          companyAccountNumber || "",
          biodataName,
          "",
          biodataAccountNo,
          biodataIfscCode,
          salaryMonthYearLabel,
          "",
          "INR",
          bankAddress,
          "",
          "",
        ];
      });

      await downloadExcelTable(
        [],
        rows,
        `salary-simple-${generatedDate}.xlsx`,
        "Salary Sheet"
      );

      setSuccess("Salary sheet Excel downloaded successfully");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError("Failed to download salary sheet Excel");
      console.error("Error downloading salary sheet Excel:", err);
    } finally {
      setDownloadingSimpleExcel(false);
    }
  };


  const hasActiveFilters =
    selectedArea || selectedYear || selectedMonth || selectedClientCompanyId || searchTerm;

  const handleBulkDeleteYear = () => {
    if (!selectedYear) {
      setError("Please select a year to delete");
      return;
    }
    setBulkDeleteType('year');
    setShowBulkDeleteConfirm(true);
  };

  const handleBulkDeleteMonthYear = () => {
    if (!selectedYear || !selectedMonth) {
      setError("Please select both month and year to delete");
      return;
    }
    setBulkDeleteType('month-year');
    setShowBulkDeleteConfirm(true);
  };

  const confirmBulkDelete = async () => {
    if (!bulkDeleteType) return;

    try {
      setDeletingBulk(true);
      setError(null);

      let result;
      if (bulkDeleteType === 'year' && selectedYear) {
        result = await salaryApi.deleteByYear(Number(selectedYear));
      } else if (bulkDeleteType === 'month-year' && selectedYear && selectedMonth) {
        result = await salaryApi.deleteByMonthAndYear(selectedMonth, Number(selectedYear));
      } else {
        setError("Invalid delete parameters");
        return;
      }

      setShowBulkDeleteConfirm(false);
      setBulkDeleteType(null);
      await fetchSalaries(1);
      setSuccess(`Successfully deleted ${result.deletedCount} salary record(s)`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError("Failed to delete salary records");
      console.error("Error deleting salaries:", err);
    } finally {
      setDeletingBulk(false);
    }
  };

  const handleAdd = () => {
    router.push("/genrate-salary");
  };

  const handleEdit = (salary: Salary) => {
    // Preserve filtered data popup state and filters when navigating to edit
    if (showFilteredDataPopup) {
      sessionStorage.setItem('reopenFilteredPopup', 'true');
      // Save current filter state
      sessionStorage.setItem('savedFilters', JSON.stringify({
        selectedArea,
        selectedYear,
        selectedMonth,
        selectedClientCompanyId,
        searchTerm,
      }));
    }
    router.push(`/genrate-salary?id=${salary.id}`);
  };

  const handleView = (salary: Salary) => {
    router.push(`/genrate-salary?id=${salary.id}`);
  };

  const handleDelete = (salary: Salary) => {
    setSalaryToDelete(salary);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!salaryToDelete) return;

    try {
      setDeletingId(salaryToDelete.id);
      await salaryApi.delete(salaryToDelete.id);
      await fetchSalaries(currentPage);
      setShowDeleteConfirm(false);
      setSalaryToDelete(null);
    } catch (err) {
      setError("Failed to delete salary record");
    } finally {
      setDeletingId(null);
    }
  };

  const totalPages = Math.ceil(totalRecords / limit);

  // Fetch all filtered data (without pagination) for popup
  const fetchAllFilteredData = async (openPopup: boolean = true) => {
    try {
      setLoadingFilteredData(true);
      setError(null);

      const query: QuerySalaryDto = {
        page: 1,
        limit: 10000, // Large limit to get all records
        sortBy: "createdAt",
        sortOrder: "desc",
        ...(searchTerm && { biodataId: searchTerm }),
        ...(selectedArea && { area: selectedArea }),
        ...(selectedYear && { year: Number(selectedYear) }),
        ...(selectedMonth && { month: selectedMonth }),
        ...(selectedClientCompanyId && { clientCompanyId: selectedClientCompanyId }),
      };

      const response = await salaryApi.getAll(query);
      setFilteredDataList(response.data);
      if (openPopup) {
        setShowFilteredDataPopup(true);
      }
    } catch (err) {
      setError("Failed to fetch filtered salary records");
      console.error("Error fetching filtered salaries:", err);
    } finally {
      setLoadingFilteredData(false);
    }
  };

  // This useEffect is now handled above in the filter restoration useEffect

  // Reopen popup after filters are applied and data is loaded (when returning from edit)
  useEffect((): any => {
    const shouldReopenPopup = sessionStorage.getItem('reopenFilteredPopup') === 'true';
    const hasActiveFilters = selectedArea || selectedYear || selectedMonth || selectedClientCompanyId || searchTerm;
    
    // Only reopen if we have active filters, data is loaded, and we're not currently loading
    if (shouldReopenPopup && !loading && hasActiveFilters && salaryList.length > 0) {
      // Use a small delay to ensure state is fully updated
      const timer = setTimeout(async () => {
        sessionStorage.removeItem('reopenFilteredPopup');
        sessionStorage.removeItem('savedFilters');
        await fetchAllFilteredData(true);
      }, 200);
      
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, selectedArea, selectedYear, selectedMonth, selectedClientCompanyId, searchTerm, salaryList.length]); // Run when loading completes, filters change, or data updates

  // Download filtered data as CSV
  const handleDownloadCSV = async () => {
    try {
      setLoadingFilteredData(true);
      setError(null);

      const query: QuerySalaryDto = {
        page: 1,
        limit: 10000,
        sortBy: "createdAt",
        sortOrder: "desc",
        ...(searchTerm && { biodataId: searchTerm }),
        ...(selectedArea && { area: selectedArea }),
        ...(selectedYear && { year: Number(selectedYear) }),
        ...(selectedMonth && { month: selectedMonth }),
        ...(selectedClientCompanyId && { clientCompanyId: selectedClientCompanyId }),
      };

      const response = await salaryApi.getAll(query);
      const data = response.data;

      // Create CSV content
      const headers = [
        "No",
        "Name",
        "ESIC NO",
        "PF NO",
        "Ticket No",
        "Basic Duty",
        "Extra Duty",
        "Basic Amt",
        "Extra Amt",
        "Total Amt",
        "Adv",
        "Mess",
        "P Tax",
        "PF",
        "ESIC",
        "Uni",
        "Total Ded",
        "NET Amt",
        "Month",
        "Year"
      ];

      const rows = data.map((salary, index) => {
        // First group = Basic Duty and Basic Amount
        const basicGroup = salary.groups[0];
        // Other groups = Extra Duty and Extra Amount (sum all extra groups)
        const extraGroups = salary.groups.slice(1);
        
        const basicDuty = basicGroup?.days || 0;
        const extraDuty = extraGroups.reduce((sum, group) => sum + (group.days || 0), 0);
        const totalSalary = salary.totalSalary || 0;
        const basicAmt = basicGroup?.calculatedSalary || 0;
        // Extra Amt = Total Amt - Basic Amt
        const extraAmt = totalSalary - basicAmt;
        const totalDed = (salary.advance?.reduce((a, b) => a + b, 0) || 0) + 
                        (salary.mess || 0) + 
                        (salary.ptaxTotal || 0) + 
                        (salary.pf || 0) + 
                        (salary.esic || 0) + 
                        (salary.uniform || 0);

        return [
          index + 1,
          salary.biodata?.name || salary.biodataId,
          salary.biodata?.esic || "0",
          salary.biodata?.pf || "0",
          salary.biodata?.employeeId || "",
          basicDuty,
          extraDuty,
          basicAmt,
          extraAmt,
          salary.totalSalary || 0,
          salary.advance?.reduce((a, b) => a + b, 0) || 0,
          salary.mess || 0,
          salary.ptaxTotal || 0,
          salary.pf || 0,
          salary.esic || 0,
          salary.uniform || 0,
          totalDed,
          salary.netSalary || 0,
          salary.month,
          new Date(salary.createdAt).getFullYear()
        ];
      });

      const csvContent = [
        headers.join(","),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
      ].join("\n");

      // Create blob and download
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `salary-export-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setSuccess("CSV file downloaded successfully");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError("Failed to download CSV");
      console.error("Error downloading CSV:", err);
    } finally {
      setLoadingFilteredData(false);
    }
  };


  if (isAuthenticated && !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-md">
          <div className="mb-4 text-6xl text-red-500">🚫</div>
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
        <Header currentPage="salary-list" />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 text-center md:text-left">Salary Records</h1>
              <p className="mt-1 text-sm text-gray-500 text-center md:text-left">
                Manage and view all generated salary records
              </p>
            </div>
            <button
              onClick={handleAdd}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 md:w-auto"
            >
              <Plus className="h-4 w-4" />
              Generate Salary
            </button>
          </div>

          {/* Search and Filters */}
          <div className="mb-6 space-y-4">
            <form onSubmit={handleSearch} className="flex flex-col gap-2 md:flex-row">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by Biodata ID..."
                    className="w-full rounded-md border border-gray-300 bg-white pl-10 pr-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-md bg-gray-600 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 sm:w-auto"
                >
                  Search
                </button>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  onClick={() => setShowFilters(!showFilters)}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium sm:w-auto ${
                    showFilters || hasActiveFilters
                      ? "bg-indigo-600 text-white hover:bg-indigo-700"
                      : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <Filter className="h-4 w-4" />
                  Filters
                  {hasActiveFilters && (
                    <span className="ml-1 rounded-full bg-white px-2 py-0.5 text-xs text-indigo-600">
                      {[
                        selectedArea,
                        selectedYear,
                        selectedMonth,
                        selectedClientCompanyId,
                        searchTerm,
                      ].filter(Boolean).length}
                    </span>
                  )}
                </button>
                {hasActiveFilters && (
                  <>
                    <button
                      type="button"
                      onClick={() => fetchAllFilteredData(true)}
                      disabled={loadingFilteredData}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      <Eye className="h-4 w-4" />
                      {loadingFilteredData ? "Loading..." : "View Filtered Data"}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadCSV}
                      disabled={loadingFilteredData}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      <Download className="h-4 w-4" />
                      {loadingFilteredData ? "Downloading..." : "Download CSV"}
                    </button>
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 sm:w-auto"
                    >
                      <X className="h-4 w-4" />
                      Clear
                    </button>
                  </>
                )}
              </div>
            </form>

            {/* Filter Panel */}
            {showFilters && (
              <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                  {/* Area Filter */}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Area
                    </label>
                    <select
                      value={selectedArea}
                      onChange={(e) => {
                        setSelectedArea(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    >
                      <option value="">All Areas</option>
                      {areas.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Client Company Filter */}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Client Company
                    </label>
                    <select
                      value={selectedClientCompanyId}
                      onChange={(e) => {
                        setSelectedClientCompanyId(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    >
                      <option value="">All Client Companies</option>
                      {clientCompanies.map((company) => (
                        <option key={company.id} value={company.id.toString()}>
                          {company.clientCompanyName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Year Filter */}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Year
                    </label>
                    <select
                      value={selectedYear}
                      onChange={(e) => {
                        setSelectedYear(e.target.value ? Number(e.target.value) : "");
                        setCurrentPage(1);
                      }}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    >
                      <option value="">All Years</option>
                      {years.map((year) => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Month Filter */}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Month
                    </label>
                    <select
                      value={selectedMonth}
                      onChange={(e) => {
                        setSelectedMonth(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    >
                      <option value="">All Months</option>
                      {MONTHS.map((month) => (
                        <option key={month} value={month}>
                          {month}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Bulk Delete Actions */}
                <div className="mt-4 flex flex-col gap-2 border-t border-gray-200 pt-4 md:flex-row">
                  <button
                    type="button"
                    onClick={handleBulkDeleteYear}
                    disabled={!selectedYear || deletingBulk}
                    className="flex-1 rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingBulk ? "Deleting..." : `Delete All ${selectedYear || "Year"} Data`}
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkDeleteMonthYear}
                    disabled={!selectedYear || !selectedMonth || deletingBulk}
                    className="flex-1 rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingBulk
                      ? "Deleting..."
                      : `Delete ${selectedMonth || "Month"} ${selectedYear || "Year"} Data`}
                  </button>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-4 rounded-md bg-green-50 p-4">
              <p className="text-sm text-green-800">{success}</p>
            </div>
          )}

          {/* Salary List */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-gray-500">Loading...</div>
            </div>
          ) : salaryList.length === 0 ? (
            <div className="rounded-lg bg-white p-12 text-center shadow">
              <p className="text-gray-500">No salary records found</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg bg-white shadow">
              <table className="min-w-[900px] w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Employee
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Month
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Area
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Groups
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Total Salary
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Net Salary
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Created At
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {salaryList.map((salary) => (
                    <tr key={salary.id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                        <div className="flex items-center gap-3">
                          {salary.biodata?.photo ? (
                            <img
                              src={salary.biodata.photo}
                              alt={salary.biodata.name || 'Employee'}
                              className="h-10 w-10 rounded-full border-2 border-gray-300 object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-gray-300 bg-gray-100 text-xs font-medium text-gray-600">
                              {salary.biodata?.name?.charAt(0)?.toUpperCase() || 'E'}
                            </div>
                          )}
                          <div>
                            <div className="font-medium text-gray-900">
                              {salary.biodata?.name || salary.biodataId}
                            </div>
                            {salary.biodata?.employeeId && (
                              <div className="text-xs text-gray-500">
                                ID: {salary.biodata.employeeId}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                        {salary.month}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {salary.area}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {salary.groups.length} group(s)
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                        ₹{salary.totalSalary?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm font-semibold text-indigo-600">
                        ₹{salary.netSalary?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                        {new Date(salary.createdAt).toLocaleDateString()}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleView(salary)}
                            className="text-blue-600 hover:text-blue-900"
                            title="View"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(salary)}
                            className="text-indigo-600 hover:text-indigo-900"
                            title="Edit"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(salary)}
                            disabled={deletingId === salary.id}
                            className="text-red-600 hover:text-red-900 disabled:opacity-50"
                            title="Delete"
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-gray-700">
                Showing {(currentPage - 1) * limit + 1} to{" "}
                {Math.min(currentPage * limit, totalRecords)} of {totalRecords} results
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  Previous
                </button>
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  Next
                </button>
              </div>
            </div>
          )}

          {/* Delete Confirmation Modal */}
          {showDeleteConfirm && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
              <div className="rounded-lg bg-white p-6 shadow-xl">
                <h3 className="mb-4 text-lg font-semibold text-gray-900">
                  Confirm Delete
                </h3>
                <p className="mb-6 text-sm text-gray-600">
                  Are you sure you want to delete this salary record? This action cannot be undone.
                </p>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      setSalaryToDelete(null);
                    }}
                    className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDelete}
                    disabled={deletingId !== null}
                    className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingId ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bulk Delete Confirmation Modal */}
          {showBulkDeleteConfirm && bulkDeleteType && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
              <div className="rounded-lg bg-white p-6 shadow-xl max-w-md w-full mx-4">
                <h3 className="mb-4 text-lg font-semibold text-red-600">
                  Confirm Bulk Delete
                </h3>
                <p className="mb-6 text-sm text-gray-600">
                  {bulkDeleteType === 'year' && selectedYear && (
                    <>
                      Are you sure you want to delete <strong>ALL</strong> salary records for the year{" "}
                      <strong>{selectedYear}</strong>? This action cannot be undone and will delete all salary records created in {selectedYear}.
                    </>
                  )}
                  {bulkDeleteType === 'month-year' && selectedYear && selectedMonth && (
                    <>
                      Are you sure you want to delete <strong>ALL</strong> salary records for{" "}
                      <strong>{selectedMonth} {selectedYear}</strong>? This action cannot be undone.
                    </>
                  )}
                </p>
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setShowBulkDeleteConfirm(false);
                      setBulkDeleteType(null);
                    }}
                    disabled={deletingBulk}
                    className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmBulkDelete}
                    disabled={deletingBulk}
                    className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingBulk ? "Deleting..." : "Delete All"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Filtered Data Popup */}
          {showFilteredDataPopup && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-[95vw] max-h-[90vh] overflow-hidden flex flex-col">
                <div className="flex flex-col gap-3 border-b border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-lg font-semibold text-gray-900 sm:text-xl">
                    Filtered Salary Data ({filteredDataList.length} records)
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <button
                      onClick={handleDownloadPDF}
                      disabled={downloadingPdf || downloadingExcel || downloadingSimplePdf || downloadingSimpleExcel || filteredDataList.length === 0}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      <Download className="h-4 w-4" />
                      {downloadingPdf ? "Generating PDF..." : "Download PDF"}
                    </button>
                    <button
                      onClick={handleDownloadExcel}
                      disabled={downloadingPdf || downloadingExcel || downloadingSimplePdf || downloadingSimpleExcel || filteredDataList.length === 0}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      <Download className="h-4 w-4" />
                      {downloadingExcel ? "Generating Excel..." : "Download Excel"}
                    </button>
                    {/* <button
                      onClick={handleDownloadSimplePDF}
                      disabled={downloadingPdf || downloadingSimplePdf || filteredDataList.length === 0}
                      className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Download className="h-4 w-4" />
                      {downloadingSimplePdf ? "Generating..." : "Download Simple PDF"}
                    </button> */}
                    <button
                      onClick={() => setShowPaymentDetailsPopup(true)}
                      disabled={downloadingSimplePdf || downloadingSimpleExcel || filteredDataList.length === 0}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      <Download className="h-4 w-4" />
                      {downloadingSimplePdf || downloadingSimpleExcel ? "Generating..." : "Salary Sheet (PDF/Excel)"}
                    </button>
                    <button
                      onClick={handleDownloadSimpleExcel}
                      disabled={downloadingSimplePdf || downloadingSimpleExcel || filteredDataList.length === 0}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      <Download className="h-4 w-4" />
                      {downloadingSimpleExcel ? "Generating Excel..." : "Salary Sheet Excel"}
                    </button>
                    <button
                      onClick={handleDownloadAttendanceMuster}
                      disabled={downloadingAttendanceMuster || downloadingAttendanceMusterExcel || filteredDataList.length === 0 || !selectedClientCompanyId}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      <Download className="h-4 w-4" />
                      {downloadingAttendanceMuster ? "Generating PDF..." : "Attendance Muster PDF"}
                    </button>
                    <button
                      onClick={handleDownloadAttendanceMusterExcel}
                      disabled={downloadingAttendanceMuster || downloadingAttendanceMusterExcel || filteredDataList.length === 0 || !selectedClientCompanyId}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-fuchsia-600 px-4 py-2 text-sm font-medium text-white hover:bg-fuchsia-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      <Download className="h-4 w-4" />
                      {downloadingAttendanceMusterExcel ? "Generating Excel..." : "Attendance Muster Excel"}
                    </button>
                    <button
                      onClick={handleCloseFilteredDataPopup}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-6 w-6" />
                    </button>
                  </div>
                </div>
                <div className="flex-1 overflow-auto p-4">
                  {loadingFilteredData ? (
                    <div className="flex items-center justify-center py-12">
                      <div className="text-gray-500">Loading...</div>
                    </div>
                  ) : filteredDataList.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      No records found
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-[1250px] divide-y divide-gray-200 border border-gray-300">
                        <thead className="bg-gray-100">
                          <tr>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              No
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              Name / ESIC NO / PF NO
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              Ticket No
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              Basic Duty / Extra Duty
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              Basic Amt / Extra Amt
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              Total Amt
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              Adv
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              Mess
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              P Tax
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              PF / ESIC
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              Uni
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              Total Ded
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              NET Amt
                            </th>
                            <th className="px-3 py-2 text-center text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300">
                              Edit
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {(() => {
                            // Calculate totals
                            let totalAmount = 0;
                            let totalAdv = 0;
                            let totalMess = 0;
                            let totalPTax = 0;
                            let totalPF = 0;
                            let totalESIC = 0;
                            let totalUniform = 0;
                            let totalDeduction = 0;
                            let totalNetAmount = 0;

                            const rows = filteredDataList.map((salary, index) => {
                              // First group = Basic Duty and Basic Amount
                              const basicGroup = salary.groups[0];
                              // Other groups = Extra Duty and Extra Amount (sum all extra groups)
                              const extraGroups = salary.groups.slice(1);
                              
                              const basicDuty = basicGroup?.days || 0;
                              const extraDuty = extraGroups.reduce((sum, group) => sum + (group.days || 0), 0);
                              const totalSalary = Math.round(salary.totalSalary || 0);
                              const basicAmt = Math.round(basicGroup?.calculatedSalary || 0);
                              // Extra Amt = Total Amt - Basic Amt
                              const extraAmt = totalSalary - basicAmt;
                              const advance = Math.round(salary.advance?.reduce((a, b) => a + b, 0) || 0);
                              const mess = Math.round(salary.mess || 0);
                              const ptax = Math.round(salary.ptaxTotal || 0);
                              const pf = Math.round(salary.pf || 0);
                              const esic = Math.round(salary.esic || 0);
                              const uniform = Math.round(salary.uniform || 0);
                              const totalDed = advance + mess + ptax + pf + esic + uniform;
                              const netSalary = Math.round(salary.netSalary || 0);

                              // Add to totals
                              totalAmount += totalSalary;
                              totalAdv += advance;
                              totalMess += mess;
                              totalPTax += ptax;
                              totalPF += pf;
                              totalESIC += esic;
                              totalUniform += uniform;
                              totalDeduction += totalDed;
                              totalNetAmount += netSalary;

                            return (
                              <tr key={salary.id} className="hover:bg-gray-50">
                                <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                  {index + 1}
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                  <div>
                                    <div className="font-medium">{salary.biodata?.name || salary.biodataId}</div>
                                    <div className="text-xs text-gray-500 my-1">
                                      (PF-{salary.biodata?.pf || "0"} ESIC-{salary.biodata?.esic || "0"})
                                    </div>
                                    {salary.biodata?.accountNo && (
                                      <div className="text-xs text-gray-500">
                                        A/C-{salary.biodata?.accountNo || "0"}
                                      </div>
                                    )}
                                  </div>
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                  {salary.biodata?.employeeId || "0"}
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                  {basicDuty} / {extraDuty}
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                  {basicAmt.toLocaleString('en-IN')} / {extraAmt.toLocaleString('en-IN')}
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                  {totalSalary.toLocaleString('en-IN')}
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                  {advance || "0"}
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                  {mess || "0"}
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                  {ptax || "0"}
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                  {pf || "0"} / {esic || "0"}
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                  {uniform || "0"}
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                  {totalDed.toLocaleString('en-IN')}
                                </td>
                                <td className="px-3 py-2 text-sm font-semibold text-gray-900 border border-gray-300">
                                  {netSalary.toLocaleString('en-IN')}
                                </td>
                                <td className="px-3 py-2 text-center border border-gray-300">
                                  <button
                                    onClick={() => handleEdit(salary)}
                                    className="text-indigo-600 hover:text-indigo-900"
                                    title="Edit"
                                  >
                                    <Edit2 className="h-4 w-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                            });

                            return (
                              <>
                                {rows}
                                {/* Totals Section */}
                                <tr>
                                  <td colSpan={15} className="px-4 py-4 bg-white">
                                    <div className="space-y-2">
                                      {/* Section 1 - Above separator */}
                                      <div className="text-base font-bold text-black">
                                        <div>Salary Total Amount = {totalAmount.toLocaleString('en-IN')}</div>
                                        <div>Advance Total Amount = {totalAdv.toLocaleString('en-IN')}</div>
                                        <div>Mess Total Amount = {totalMess.toLocaleString('en-IN')}</div>
                                        <div>P Tax Total Amount = {totalPTax.toLocaleString('en-IN')}</div>
                                        <div>PF Total Amount = {totalPF.toLocaleString('en-IN')}</div>
                                        <div>Esic Total Amount = {totalESIC.toLocaleString('en-IN')}</div>
                                        <div>Uniform Total Amount = {totalUniform.toLocaleString('en-IN')}</div>
                                        <div>Deduction Total Amount = {totalDeduction.toLocaleString('en-IN')}</div>
                                        <div>Net Total Amount = {totalNetAmount.toLocaleString('en-IN')}</div>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              </>
                            );
                          })()}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Payment Details Popup */}
          {showPaymentDetailsPopup && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                <div className="flex items-center justify-between p-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Payment Details
                  </h3>
                  <button
                    onClick={() => setShowPaymentDetailsPopup(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Paid by
                    </label>
                    <select
                      value={paymentBank}
                      onChange={(e) => setPaymentBank(e.target.value)}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    >
                      <option value="SBI">SBI</option>
                      <option value="UBI">UBI</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Cheque No.
                    </label>
                    <input
                      type="text"
                      value={paymentChequeNo}
                      onChange={(e) => setPaymentChequeNo(e.target.value)}
                      placeholder="Enter cheque number"
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-4">
                    <button
                      onClick={() => {
                        setShowPaymentDetailsPopup(false);
                        setPaymentBank('SBI');
                        setPaymentChequeNo('');
                      }}
                      className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        setShowPaymentDetailsPopup(false);
                        handleDownloadSimplePDF();
                      }}
                      className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                    >
                      Download PDF
                    </button>
                    <button
                      onClick={() => {
                        setShowPaymentDetailsPopup(false);
                        handleDownloadSimpleExcel();
                      }}
                      className="rounded-md bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-700"
                    >
                      Download Excel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </ProtectedRoute>
  );
};

export default SalaryListPage;
