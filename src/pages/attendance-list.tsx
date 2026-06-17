import React, { useEffect, useState } from "react";
import { Download, Edit2, Eye, Filter, Plus, Search, Trash2, X } from "lucide-react";
import { useRouter } from "next/router";
import Header from "../components/Header";
import { ProtectedRoute } from "../components/AuthGuard";
import { attendanceApi } from "../utils/attendance-api";
import { biodataApi } from "../utils/biodata-api";
import { clientCompanyApi } from "../utils/client-company-api";
import type { Attendance, QueryAttendanceDto } from "../types/attendance";
import type { Biodata } from "../types/biodata";
import type { ClientCompany } from "../types/client-company";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const AttendanceListPage: React.FC = () => {
  const router = useRouter();
  const [attendanceList, setAttendanceList] = useState<Attendance[]>([]);
  const [filteredDataList, setFilteredDataList] = useState<Attendance[]>([]);
  const [clientCompanies, setClientCompanies] = useState<ClientCompany[]>([]);
  const [areas, setAreas] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingFilteredData, setLoadingFilteredData] = useState(false);
  const [downloadingAttendanceMuster, setDownloadingAttendanceMuster] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedArea, setSelectedArea] = useState("");
  const [selectedYear, setSelectedYear] = useState<number | "">(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState("All Months");
  const [selectedClientCompanyId, setSelectedClientCompanyId] = useState("");
  const [showFilters, setShowFilters] = useState(true);
  const [showFilteredDataPopup, setShowFilteredDataPopup] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [attendanceToDelete, setAttendanceToDelete] = useState<Attendance | null>(null);

  const limit = 10;
  const years = Array.from({ length: 10 }, (_, index) => new Date().getFullYear() - 5 + index);

  useEffect(() => {
    fetchAreas();
    fetchClientCompanies();
  }, []);

  useEffect(() => {
    fetchAttendance(1);
  }, [selectedArea, selectedYear, selectedMonth, selectedClientCompanyId]);

  const buildQuery = (page: number, pageLimit = limit): QueryAttendanceDto => ({
    page,
    limit: pageLimit,
    sortBy: "createdAt",
    sortOrder: "desc",
    ...(searchTerm && { biodataId: searchTerm }),
    ...(selectedArea && { area: selectedArea }),
    ...(selectedYear && { year: Number(selectedYear) }),
    ...(selectedMonth !== "All Months" && { month: selectedMonth || "" }),
    ...(selectedClientCompanyId && { clientCompanyId: selectedClientCompanyId }),
  });

  const fetchAreas = async () => {
    const response = await biodataApi.getAll({ page: 1, limit: 10000 });
    const uniqueAreas = Array.from(
      new Set(response.data.map((biodata: Biodata) => biodata.area).filter(Boolean)),
    ).sort() as string[];
    setAreas(uniqueAreas);
  };

  const fetchClientCompanies = async () => {
    const response = await clientCompanyApi.getAll({ page: 1, limit: 1000 });
    setClientCompanies(response.data);
  };

  const fetchAttendance = async (page = 1) => {
    try {
      setLoading(true);
      setError(null);
      const response = await attendanceApi.getAll(buildQuery(page));
      setAttendanceList(response.data);
      setTotalRecords(response.total);
      setCurrentPage(page);
    } catch {
      setError("Failed to fetch attendance records");
    } finally {
      setLoading(false);
    }
  };

  const fetchAllFilteredData = async () => {
    if (!selectedClientCompanyId) {
      setError("First select client company");
      return;
    }

    try {
      setError(null);
      setLoadingFilteredData(true);
      const response = await attendanceApi.getAll(buildQuery(1, 10000));
      const companyScopedData = response.data
        .map((attendance) => ({
          ...attendance,
          groups: selectedClientCompanyId
            ? attendance.groups.filter(
              (group) => String(group.clientCompanyId) === String(selectedClientCompanyId),
            )
            : attendance.groups,
        }))
        .filter((attendance) => attendance.groups.length > 0);
      setFilteredDataList(companyScopedData);
      setShowFilteredDataPopup(true);
    } catch {
      setError("Failed to fetch filtered attendance records");
    } finally {
      setLoadingFilteredData(false);
    }
  };

  const handleShowData = () => {
    fetchAllFilteredData();
  };

  const handleDelete = (attendance: Attendance) => {
    setAttendanceToDelete(attendance);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!attendanceToDelete) return;
    try {
      setDeletingId(attendanceToDelete.id);
      await attendanceApi.delete(attendanceToDelete.id);
      fetchAttendance(currentPage);
      setShowDeleteConfirm(false);
      setAttendanceToDelete(null);
    } catch {
      setError("Failed to delete attendance record");
    } finally {
      setDeletingId(null);
    }
  };

  const getDaysInMonth = (month: string, year?: number): number => {
    const monthIndex = MONTHS.indexOf(month);
    if (monthIndex === -1) return 31;
    const currentYear = year || new Date().getFullYear();
    return new Date(currentYear, monthIndex + 1, 0).getDate();
  };

  const getAttendanceCompanyNames = (attendance: Attendance): string => {
    const scopedGroups = selectedClientCompanyId
      ? attendance.groups.filter(
        (group) => String(group.clientCompanyId) === String(selectedClientCompanyId),
      )
      : attendance.groups;

    const names = scopedGroups
      .map((group) =>
        clientCompanies.find((company) => String(company.id) === String(group.clientCompanyId))
          ?.clientCompanyName || String(group.clientCompanyId),
      )
      .filter(Boolean);

    const uniqueNames = Array.from(new Set(names));
    return uniqueNames.join(", ");
  };

  const getScopedGroups = (attendance: Attendance) =>
    selectedClientCompanyId
      ? attendance.groups.filter(
        (group) => String(group.clientCompanyId) === String(selectedClientCompanyId),
      )
      : attendance.groups;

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

      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const margin = 6;
      const pageWidth = doc.internal.pageSize.getWidth();
      const usableWidth = pageWidth - margin * 2;
      const pageHeight = doc.internal.pageSize.getHeight();

      const companyFilteredData = filteredDataList.filter((attendance) =>
        attendance.groups.some(
          (group) => group.clientCompanyId.toString() === selectedClientCompanyId,
        ),
      );

      if (companyFilteredData.length === 0) {
        setError("No records found for the selected company");
        return;
      }

      const company = clientCompanies.find(
        (clientCompany) => clientCompany.id.toString() === selectedClientCompanyId,
      );
      const companyName = company?.clientCompanyName || "Unknown Company";
      const monthName =
        selectedMonth || new Date().toLocaleDateString("en-IN", { month: "long" });
      const year = selectedYear || new Date().getFullYear();
      const monthIndex = MONTHS.indexOf(monthName);
      const prevMonthIndex = monthIndex === 0 ? 11 : monthIndex - 1;
      const prevMonthName = MONTHS[prevMonthIndex] || "";
      const prevMonthYear = monthIndex === 0 ? Number(year) - 1 : Number(year);

      const useCustomDateRange =
        company?.enableCustomDateRange &&
        company.previousMonthDay !== undefined &&
        company.currentMonthDay !== undefined;

      let dateRange: Array<{ day: number; monthName: string; monthYear: number }> = [];

      if (
        useCustomDateRange &&
        company &&
        company.previousMonthDay !== undefined &&
        company.currentMonthDay !== undefined
      ) {
        const prevMonthDaysInMonth = getDaysInMonth(prevMonthName, prevMonthYear);
        for (let day = company.previousMonthDay; day <= prevMonthDaysInMonth; day++) {
          dateRange.push({ day, monthName: prevMonthName, monthYear: prevMonthYear });
        }
        for (let day = 1; day <= company.currentMonthDay; day++) {
          dateRange.push({ day, monthName, monthYear: Number(year) });
        }
      } else {
        const daysInMonth = selectedMonth
          ? getDaysInMonth(selectedMonth, Number(year))
          : 31;
        for (let day = 1; day <= daysInMonth; day++) {
          dateRange.push({ day, monthName, monthYear: Number(year) });
        }
      }

      const totalDaysInRange = dateRange.length;
      const attendanceData: Array<{
        name: string;
        fatherName: string;
        designation: string;
        daysPresent: number[];
        nightDaysPresent: number[];
        extraDutiesDays: number[];
        nightExtraDutiesDays: number[];
        extraDuties: number;
        nightExtraDuties: number;
        monthDays: number;
        nightDays: number;
        totalDuties: number;
      }> = [];

      companyFilteredData.forEach((attendance) => {
        attendance.groups.forEach((group) => {
          if (group.clientCompanyId.toString() === selectedClientCompanyId) {
            const daysPresent = group.daysPresent || [];
            const nightDaysPresent = (group as any).nightDaysPresent || [];
            const extraDutiesDays = group.extraDutiesDays || [];
            const nightExtraDutiesDays =
              (group as any).nightExtraDutiesDays || [];
            const monthDays = daysPresent.length || Number(group.days || 0);
            const nightDays =
              nightDaysPresent.length || Number((group as any).nightDays || 0);
            const extraDuties =
              extraDutiesDays.length || Number(group.extraDuties || 0);
            const nightExtraDuties =
              nightExtraDutiesDays.length ||
              Number((group as any).nightExtraDuties || 0);

            const totalDuties =
              monthDays + nightDays + extraDuties + nightExtraDuties;

            attendanceData.push({
              name: attendance.biodata?.name || attendance.biodataId || "-",
              fatherName: attendance.biodata?.fathersName || "-",
              designation: group.designation || "-",
              daysPresent,
              nightDaysPresent,
              extraDutiesDays,
              nightExtraDutiesDays,
              extraDuties,
              nightExtraDuties,
              monthDays,
              nightDays,
              totalDuties,
            });
          }
        });
      });

      const drawHeader = () => {
        let yPos = margin + 3;

        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text(
          "Industrial Security Bureau-1",
          margin + (usableWidth - doc.getTextWidth("Industrial Security Bureau-1")) / 2,
          yPos,
        );
        yPos += 8;

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");

        const unitLabel = "Unit:";
        doc.text(unitLabel, margin, yPos);
        doc.setFont("helvetica", "bold");
        doc.text(companyName, margin + doc.getTextWidth(unitLabel) + 2, yPos);

        const attendanceMusterText = "ATTENDANCE MUSTER";
        const attendanceMusterWidth = doc.getTextWidth(attendanceMusterText);
        doc.text(
          attendanceMusterText,
          margin + (usableWidth - attendanceMusterWidth) / 2,
          yPos,
        );

        doc.setFont("helvetica", "normal");
        const monthLabel = "Month:";
        const monthValue = `${monthName} ${year}`;
        const totalRightWidth =
          doc.getTextWidth(monthLabel) + doc.getTextWidth(monthValue);
        let rightX = pageWidth - margin - totalRightWidth - 5;

        doc.text(monthLabel, rightX, yPos);
        rightX += doc.getTextWidth(monthLabel) + 2;
        doc.setFont("helvetica", "bold");
        doc.text(monthValue, rightX, yPos);

        return yPos;
      };

      const headerEndY = drawHeader();
      const tableStartY = headerEndY + 3;
      const srNoWidth = 8;
      const nameWidth = 30;
      const fatherNameWidth = 30;
      const designWidth = 15;
      const dayColumnWidth =
        (usableWidth - srNoWidth - nameWidth - fatherNameWidth - designWidth - 15) /
        (totalDaysInRange + 3);
      // const summaryWidth = dayColumnWidth * 1.8;

      const dayHeaders: string[] = [];
      if (useCustomDateRange && company) {
        let currentHeaderMonth = "";
        dateRange.forEach(({ day, monthName }) => {
          if (monthName !== currentHeaderMonth) {
            currentHeaderMonth = monthName;
            dayHeaders.push(`${monthName.substring(0, 3)}-${day}`);
          } else {
            dayHeaders.push(day.toString());
          }
        });
      } else {
        dayHeaders.push(...dateRange.map((date) => date.day.toString()));
      }

      const headers = [
        "Sr. No.",
        "Name",
        "Father's Name",
        "Designation",
        ...dayHeaders,
        "Day Present",
        "Night Present",
        "Day Extra",
        "Night Extra",
        "Total Duties",
      ];

      const tableBody = attendanceData.map((row, index) => {
        const rowData: Array<string | number> = [
          index + 1,
          row.name,
          row.fatherName,
          row.designation,
        ];

        dateRange.forEach(({ day }) => {
          const isExtra = row.extraDutiesDays.includes(day);
          const isPresent = row.daysPresent.includes(day);
          const isNightExtra = row.nightExtraDutiesDays.includes(day);
          const isNightPresent = row.nightDaysPresent.includes(day);

          const codes: string[] = [];
          if (isPresent) codes.push("D");
          if (isExtra) codes.push("DE");
          if (isNightPresent) codes.push("N");
          if (isNightExtra) codes.push("NE");

          if (codes.length > 2) {
            rowData.push(codes.join(""));
          } else if (codes.length === 2) {
            if (isPresent && isExtra) rowData.push("PP");
            else rowData.push(codes.join(""));
          } else if (codes.length === 1) {
            if (isPresent || isExtra) rowData.push("P");
            else rowData.push(codes[0]!);
          } else {
            rowData.push("");
          }
        });

        rowData.push(row.monthDays);
        rowData.push(row.nightDays);
        rowData.push(row.extraDuties);
        rowData.push(row.nightExtraDuties);
        rowData.push(row.totalDuties);
        return rowData;
      });

      const totalsByDesignation: Record<
        string,
        {
          dayPresent: number;
          nightPresent: number;
          extraDuties: number;
          nightExtraDuties: number;
          totalDuties: number;
        }
      > = {};
      attendanceData.forEach((row) => {
        if (!totalsByDesignation[row.designation]) {
          totalsByDesignation[row.designation] = {
            dayPresent: 0,
            nightPresent: 0,
            extraDuties: 0,
            nightExtraDuties: 0,
            totalDuties: 0,
          };
        }
        const totals = totalsByDesignation[row.designation]!;
        totals.dayPresent += row.monthDays;
        totals.nightPresent += row.nightDays;
        totals.extraDuties += row.extraDuties;
        totals.nightExtraDuties += row.nightExtraDuties;
        totals.totalDuties += row.totalDuties;
      });

      const grandTotal = {
        dayPresent: attendanceData.reduce((sum, row) => sum + row.monthDays, 0),
        nightPresent: attendanceData.reduce((sum, row) => sum + row.nightDays, 0),
        extraDuties: attendanceData.reduce((sum, row) => sum + row.extraDuties, 0),
        nightExtraDuties: attendanceData.reduce(
          (sum, row) => sum + row.nightExtraDuties,
          0,
        ),
        totalDuties: attendanceData.reduce((sum, row) => sum + row.totalDuties, 0),
      };

      autoTable(doc, {
        startY: tableStartY,
        margin: { left: margin, right: margin, top: margin, bottom: margin },
        head: [headers],
        body: tableBody,
        theme: "grid",
        showHead: "everyPage",
        headStyles: {
          fillColor: [255, 255, 255],
          textColor: [0, 0, 0],
          fontStyle: "bold",
          fontSize: 6,
          lineColor: [0, 0, 0],
          lineWidth: 0.3,
          cellPadding: { top: 1.5, bottom: 1.5, left: 0.5, right: 0.5 },
          halign: "center",
        },
        bodyStyles: {
          fontSize: 8,
          textColor: [0, 0, 0],
          lineColor: [0, 0, 0],
          lineWidth: 0.1,
          cellPadding: { top: 1.5, bottom: 1.5, left: 0.5, right: 0.5 },
          halign: "center",
        },
        columnStyles: {
          0: { cellWidth: srNoWidth, halign: "center" },
          1: { cellWidth: nameWidth, halign: "left", fontSize: 8 },
          2: { cellWidth: fatherNameWidth, halign: "left", fontSize: 8 },
          3: { cellWidth: designWidth, halign: "center", fontSize: 8 },
          ...Object.fromEntries(
            Array.from({ length: totalDaysInRange }, (_, index) => [
              index + 4,
              { cellWidth: dayColumnWidth, halign: "center", fontSize: 8 },
            ]),
          ),
          [4 + totalDaysInRange]: { cellWidth: dayColumnWidth * 1.5, halign: "center" },
          [5 + totalDaysInRange]: { cellWidth: dayColumnWidth * 1.5, halign: "center" },
          [6 + totalDaysInRange]: { cellWidth: dayColumnWidth * 1.5, halign: "center" },
          [7 + totalDaysInRange]: { cellWidth: dayColumnWidth * 1.5, halign: "center" },
          [8 + totalDaysInRange]: { cellWidth: dayColumnWidth * 2, halign: "center" },
        },
        styles: {
          overflow: "linebreak",
          lineColor: [0, 0, 0],
          lineWidth: 0.1,
        },
        didDrawPage: () => {
          drawHeader();
        },
      });

      const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } })
        .lastAutoTable?.finalY || tableStartY;
      let currentY = finalY + 5;

      if (currentY + 30 > pageHeight - margin) {
        doc.addPage();
        const newHeaderEndY = drawHeader();
        currentY = newHeaderEndY + 5;
      }

      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text("Totals by Designation:", margin, currentY);
      currentY += 5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      Object.entries(totalsByDesignation).forEach(([designation, totals]) => {
        doc.text(
          `${designation} Total: ${totals.totalDuties} (Day: ${totals.dayPresent}, Night: ${totals.nightPresent}, Day Extra: ${totals.extraDuties}, Night Extra: ${totals.nightExtraDuties})`,
          margin + 5,
          currentY,
        );
        currentY += 4;
      });

      currentY += 2;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(
        `Grand Total: ${grandTotal.totalDuties} (Day: ${grandTotal.dayPresent}, Night: ${grandTotal.nightPresent}, Day Extra: ${grandTotal.extraDuties}, Night Extra: ${grandTotal.nightExtraDuties})`,
        margin,
        currentY,
      );

      const dateStr = new Date().toISOString().split("T")[0];
      const filename = `attendance-muster-${companyName.replace(/\s+/g, "-")}-${monthName}-${year}-${dateStr}.pdf`;
      const pdfBlob = doc.output("blob");
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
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

  const totalPages = Math.ceil(totalRecords / limit);

  return (
    <ProtectedRoute>
      <Header currentPage="attendance-list" />
      <main className="min-h-screen bg-gray-50 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Attendance Records</h1>
              <p className="mt-1 text-sm text-gray-600">Manage monthly attendance before salary generation.</p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
              <button onClick={() => setShowFilters(!showFilters)} className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium sm:w-auto">
                <Filter className="h-4 w-4" />
                Filters
              </button>
              <button onClick={handleShowData} className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-gray-700 px-4 py-2 text-sm font-medium text-white sm:w-auto">
                <Eye className="h-4 w-4" />
                {loadingFilteredData ? "Loading..." : "Show Data"}
              </button>
              <button onClick={() => router.push("/genrate-attendance")} className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white sm:w-auto">
                <Plus className="h-4 w-4" />
                Add Attendance
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="mb-6 rounded-lg bg-white p-4 shadow">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Biodata ID" className="w-full rounded-md border border-gray-300 py-2 pl-9 pr-3" />
                </div>
                <select value={selectedClientCompanyId} onChange={(event) => setSelectedClientCompanyId(event.target.value)} className="rounded-md border border-gray-300 px-3 py-2">
                  <option value="">All client companies</option>
                  {clientCompanies.map((company) => <option key={company.id} value={company.id}>{company.clientCompanyName}</option>)}
                </select>
                <select value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} className="rounded-md border border-gray-300 px-3 py-2">
                  <option value="">All months</option>
                  {MONTHS.map((month) => <option key={month}>{month}</option>)}
                </select>
                <select value={selectedYear} onChange={(event) => setSelectedYear(event.target.value ? Number(event.target.value) : "")} className="rounded-md border border-gray-300 px-3 py-2">
                  <option value="">All years</option>
                  {years.map((year) => <option key={year}>{year}</option>)}
                </select>
                <select value={selectedArea} onChange={(event) => setSelectedArea(event.target.value)} className="rounded-md border border-gray-300 px-3 py-2">
                  <option value="">All areas</option>
                  {areas.map((area) => <option key={area}>{area}</option>)}
                </select>
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button onClick={() => fetchAttendance(1)} className="w-full rounded-md bg-gray-700 px-4 py-2 text-sm font-medium text-white sm:w-auto">Apply</button>
                <button
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedArea("");
                    setSelectedYear("");
                    setSelectedMonth("");
                    setSelectedClientCompanyId("");
                  }}
                  className="w-full rounded-md border border-gray-300 px-4 py-2 text-sm font-medium sm:w-auto"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          {success && <div className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-700">{success}</div>}

          <div className="overflow-hidden rounded-lg bg-white shadow">
            {loading ? (
              <div className="p-8 text-center text-gray-600">Loading attendance...</div>
            ) : attendanceList.length === 0 ? (
              <div className="p-8 text-center text-gray-500">No attendance records found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px] divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {["Employee", "Month", "Year", "Area", "Client Company", "Groups", "Days", "Extra Duties", "Created", "Actions"].map((heading) => (
                        <th key={heading} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {attendanceList.map((attendance) => (
                      <tr key={attendance.id}>
                        {(() => {
                          const scopedGroups = getScopedGroups(attendance);
                          const scopedDays = scopedGroups.reduce(
                            (sum, group) =>
                              sum + (group.days || 0) + (group.nightDays || 0),
                            0,
                          );
                          const scopedExtraDuties = scopedGroups.reduce(
                            (sum, group) =>
                              sum +
                              (group.extraDuties || 0) +
                              (group.nightExtraDuties || 0),
                            0,
                          );
                          return (
                            <>
                              <td className="px-4 py-3">
                                <div className="font-medium text-gray-900">{attendance.biodata?.name || attendance.biodataId}</div>
                                <div className="text-xs text-gray-500">{attendance.biodata?.employeeId}</div>
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-700">{attendance.month}</td>
                              <td className="px-4 py-3 text-sm text-gray-700">{attendance.year}</td>
                              <td className="px-4 py-3 text-sm text-gray-700">{attendance.area || "-"}</td>
                              <td className="px-4 py-3 text-sm text-gray-700">{getAttendanceCompanyNames(attendance) || "-"}</td>
                              <td className="px-4 py-3 text-sm text-gray-700">{scopedGroups.length}</td>
                              <td className="px-4 py-3 text-sm font-medium text-gray-900">{selectedClientCompanyId ? scopedDays : attendance.totalDays || scopedDays}</td>
                              <td className="px-4 py-3 text-sm font-medium text-gray-900">{selectedClientCompanyId ? scopedExtraDuties : attendance.totalExtraDuties || scopedExtraDuties}</td>
                              <td className="px-4 py-3 text-sm text-gray-700">{new Date(attendance.createdAt).toLocaleDateString()}</td>
                              <td className="px-4 py-3">
                                <div className="flex gap-2">
                                  <button onClick={() => router.push(`/genrate-attendance?id=${attendance.id}`)} className="text-blue-600"><Edit2 className="h-4 w-4" /></button>
                                  <button disabled={deletingId === attendance.id} onClick={() => handleDelete(attendance)} className="text-red-600 disabled:text-gray-400"><Trash2 className="h-4 w-4" /></button>
                                </div>
                              </td>
                            </>
                          );
                        })()}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm text-gray-600">Page {currentPage} of {totalPages}</span>
              <div className="flex gap-2">
                <button disabled={currentPage === 1} onClick={() => fetchAttendance(currentPage - 1)} className="w-full rounded-md border border-gray-300 px-4 py-2 text-sm disabled:opacity-50 sm:w-auto">Previous</button>
                <button disabled={currentPage === totalPages} onClick={() => fetchAttendance(currentPage + 1)} className="w-full rounded-md border border-gray-300 px-4 py-2 text-sm disabled:opacity-50 sm:w-auto">Next</button>
              </div>
            </div>
          )}
        </div>
      </main>

      {showFilteredDataPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-[95vw] max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex flex-col gap-3 border-b border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-semibold text-gray-900 sm:text-xl">
                Filtered Attendance Data ({filteredDataList.length} records)
              </h2>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <button
                  onClick={handleDownloadAttendanceMuster}
                  disabled={downloadingAttendanceMuster || filteredDataList.length === 0 || !selectedClientCompanyId}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  <Download className="h-4 w-4" />
                  {downloadingAttendanceMuster ? "Generating..." : "Download Attendance Muster"}
                </button>
                <button
                  onClick={() => setShowFilteredDataPopup(false)}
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
                  <table className="w-full min-w-[900px] divide-y divide-gray-200 border border-gray-300">
                    <thead className="bg-gray-100">
                      <tr>
                        {[
                          "Employee",
                          "Month",
                          "Year",
                          "Company",
                          "Designation",
                          "Days",
                          "Night Days",
                          "Present Dates",
                          "Extra Duties",
                          "Night Extra Duties",
                        ].map((heading) => (
                          <th
                            key={heading}
                            className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-gray-700 border border-gray-300"
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredDataList.map((attendance) =>
                        attendance.groups.map((group, groupIndex) => {
                          const company = clientCompanies.find((item) => String(item.id) === group.clientCompanyId);
                          return (
                            <tr key={`${attendance.id}-${groupIndex}`} className="hover:bg-gray-50">
                              <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">{attendance.biodata?.name || attendance.biodataId}</td>
                              <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">{attendance.month}</td>
                              <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">{attendance.year}</td>
                              <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">{company?.clientCompanyName || group.clientCompanyId}</td>
                              <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">{group.designation}</td>
                              <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                {group.days}
                              </td>
                              <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                {group.nightDays || 0}
                              </td>
                              <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                {group.daysPresent?.join(", ") || "-"}
                              </td>
                              <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                {group.extraDuties || 0}
                              </td>
                              <td className="px-3 py-2 text-sm text-gray-900 border border-gray-300">
                                {group.nightExtraDuties || 0}
                              </td>
                            </tr>
                          );
                        }),
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {showDeleteConfirm && attendanceToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-screen items-center justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
            <div
              className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
              onClick={() => {
                if (deletingId !== attendanceToDelete.id) {
                  setShowDeleteConfirm(false);
                  setAttendanceToDelete(null);
                }
              }}
            ></div>
            <div className="inline-block transform overflow-hidden rounded-lg bg-white text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:align-middle">
              <div className="bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
                    <Trash2 className="h-6 w-6 text-red-600" />
                  </div>
                  <div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
                    <h3 className="text-lg font-medium text-gray-900">Delete Attendance</h3>
                    <div className="mt-2">
                      <p className="text-sm text-gray-500">
                        Are you sure you want to delete this attendance record?
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={deletingId === attendanceToDelete.id}
                  className="inline-flex w-full justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-red-700 disabled:opacity-50 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  {deletingId === attendanceToDelete.id ? "Deleting..." : "Delete"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setAttendanceToDelete(null);
                  }}
                  disabled={deletingId === attendanceToDelete.id}
                  className="mt-3 inline-flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50 sm:ml-3 sm:mt-0 sm:w-auto sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
};

export default AttendanceListPage;
