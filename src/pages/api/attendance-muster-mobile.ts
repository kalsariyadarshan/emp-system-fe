import type { NextApiRequest, NextApiResponse } from "next";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { ClientCompanyAttendance } from "../../types/client-company-attendance";
import type { ClientCompany } from "../../types/client-company";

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

type AttendanceListResponse = {
  data: ClientCompanyAttendance[];
  total: number;
};

type ClientCompanyListResponse = {
  data: ClientCompany[];
  total: number;
};

type MusterBody = {
  selectedClientCompanyId: string;
  selectedMonth?: string;
  selectedYear?: string | number;
  selectedArea?: string;
};

const getDaysInMonth = (monthName: string, year: number) => {
  const monthIndex = MONTHS.indexOf(monthName);
  if (monthIndex < 0) {
    return 31;
  }
  return new Date(year, monthIndex + 1, 0).getDate();
};

const toText = (value: string | number | undefined | null) =>
  value === undefined || value === null ? "" : String(value);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ message: "Method not allowed" });
    return;
  }

  const authorization = req.headers.authorization;
  if (!authorization) {
    res.status(401).json({ message: "Missing authorization header" });
    return;
  }

  const body = (req.body || {}) as MusterBody;
  const selectedClientCompanyId = toText(body.selectedClientCompanyId);
  if (!selectedClientCompanyId) {
    res.status(400).json({ message: "selectedClientCompanyId is required" });
    return;
  }

  const apiHost = process.env.NEXT_PUBLIC_API_URL;
  if (!apiHost) {
    res.status(500).json({ message: "NEXT_PUBLIC_API_URL is not configured" });
    return;
  }

  const normalizedHost = apiHost.endsWith("/") ? apiHost.slice(0, -1) : apiHost;
  const apiBase = `${normalizedHost}/api/v1`;
  const selectedMonth = toText(body.selectedMonth);
  const selectedYear = toText(body.selectedYear || new Date().getFullYear());
  const languageHeader = req.headers.language;
  const language = Array.isArray(languageHeader)
    ? toText(languageHeader[0])
    : toText(languageHeader) || "en";

  const attendanceParams = new URLSearchParams({
    page: "1",
    limit: "10000",
    sortBy: "createdAt",
    sortOrder: "desc",
    clientCompanyId: selectedClientCompanyId,
  });
  if (selectedMonth && selectedMonth !== "All Months") {
    attendanceParams.set("month", selectedMonth);
  }
  if (selectedYear) {
    attendanceParams.set("year", selectedYear);
  }
  try {
    const [attendanceResponse, companiesResponse] = await Promise.all([
      fetch(`${apiBase}/client-company-attendance?${attendanceParams.toString()}`, {
        method: "GET",
        headers: {
          Authorization: authorization,
          Accept: "application/json",
          Language: language,
        },
      }),
      fetch(`${apiBase}/client-company?page=1&limit=1000`, {
        method: "GET",
        headers: {
          Authorization: authorization,
          Accept: "application/json",
          Language: language,
        },
      }),
    ]);

    if (!attendanceResponse.ok) {
      res.status(attendanceResponse.status).json({ message: "Failed to fetch attendance records" });
      return;
    }
    if (!companiesResponse.ok) {
      res.status(companiesResponse.status).json({ message: "Failed to fetch client companies" });
      return;
    }

    const attendancePayload = (await attendanceResponse.json()) as AttendanceListResponse;
    const companiesPayload = (await companiesResponse.json()) as ClientCompanyListResponse;
    const attendanceList = attendancePayload.data || [];
    const clientCompanies = companiesPayload.data || [];

    const companyFilteredData = attendanceList.filter((attendance) =>
      attendance.groups.some(
        (group) => toText(group.clientCompanyId) === selectedClientCompanyId,
      ),
    );
    if (companyFilteredData.length === 0) {
      res.status(404).json({ message: "No records found for the selected company" });
      return;
    }

    const company = clientCompanies.find(
      (clientCompany) => toText(clientCompany.id) === selectedClientCompanyId,
    );
    const companyName = company?.clientCompanyName || "Unknown Company";
    const companySelectionType = String(
      company?.attendanceSelectionType || "month",
    ).toLowerCase();
    const isMonthTypeCompany = ["month", "monthly", "monthwise"].includes(
      companySelectionType,
    );
    const isAllMonths = !selectedMonth || selectedMonth === "All Months";
    const monthName = isAllMonths
      ? "All Months"
      : selectedMonth;
    const year = selectedYear || String(new Date().getFullYear());
    const monthIndex = MONTHS.indexOf(monthName);
    const prevMonthIndex = monthIndex === 0 ? 11 : monthIndex - 1;
    const prevMonthName = MONTHS[prevMonthIndex] || "";
    const prevMonthYear = monthIndex === 0 ? Number(year) - 1 : Number(year);
    const useCustomDateRange =
      Boolean(company?.enableCustomDateRange) &&
      company?.previousMonthDay !== undefined &&
      company?.currentMonthDay !== undefined;

    let dateRange: Array<{ day: number; monthName: string; monthYear: number }> = [];
    if (
      useCustomDateRange &&
      company &&
      company.previousMonthDay !== undefined &&
      company.currentMonthDay !== undefined
    ) {
      const prevMonthDaysInMonth = getDaysInMonth(prevMonthName, prevMonthYear);
      for (let day = company.previousMonthDay; day <= prevMonthDaysInMonth; day += 1) {
        dateRange.push({ day, monthName: prevMonthName, monthYear: prevMonthYear });
      }
      for (let day = 1; day <= company.currentMonthDay; day += 1) {
        dateRange.push({ day, monthName, monthYear: Number(year) });
      }
    } else {
      const daysInMonth = selectedMonth && selectedMonth !== "All Months"
        ? getDaysInMonth(selectedMonth, Number(year))
        : 31;
      for (let day = 1; day <= daysInMonth; day += 1) {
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
      monthDays: number;
      nightDays: number;
      extraDuties: number;
      nightExtraDuties: number;
      totalDuties: number;
    }> = [];

    companyFilteredData.forEach((attendance) => {
      attendance.groups.forEach((group) => {
        if (toText(group.clientCompanyId) === selectedClientCompanyId) {
          const daysPresent = Array.isArray(group.daysPresent) ? group.daysPresent : [];
          const nightDaysPresent = Array.isArray(group.nightDaysPresent)
            ? group.nightDaysPresent
            : [];
          const extraDutiesDays = Array.isArray(group.extraDutiesDays)
            ? group.extraDutiesDays
            : [];
          const nightExtraDutiesDays = Array.isArray(
            group.nightExtraDutiesDays,
          )
            ? group.nightExtraDutiesDays
            : [];

          const monthDays = daysPresent.length || Number(group.days || 0);
          const nightDays =
            nightDaysPresent.length || Number(group.nightDays || 0);
          const extraDuties =
            extraDutiesDays.length || Number(group.extraDuties || 0);
          const nightExtraDuties =
            nightExtraDutiesDays.length || Number(group.nightExtraDuties || 0);

          const totalDuties = monthDays + nightDays + extraDuties + nightExtraDuties;

          attendanceData.push({
            name: attendance.biodata?.name || attendance.biodataId || "-",
            fatherName: attendance.biodata?.fathersName || "-",
            designation: group.designation || "-",
            daysPresent,
            nightDaysPresent,
            extraDutiesDays,
            nightExtraDutiesDays,
            monthDays,
            nightDays,
            extraDuties,
            nightExtraDuties,
            totalDuties,
          });
        }
      });
    });

    if (attendanceData.length === 0) {
      res.status(404).json({ message: "No records found for the selected company" });
      return;
    }

    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const margin = 6;
    const pageWidth = doc.internal.pageSize.getWidth();
    const usableWidth = pageWidth - margin * 2;
    const pageHeight = doc.internal.pageSize.getHeight();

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
      const monthValue = isAllMonths ? "All Months" : `${monthName} ${year}`;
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
    const tableStartY = headerEndY + 10;
    const srNoWidth = 8;
    const nameWidth = 36;
    const fatherNameWidth = 34;
    const designWidth = 20;
    const remainingWidth =
      usableWidth - srNoWidth - nameWidth - fatherNameWidth - designWidth;

    if (isMonthTypeCompany) {
      const colWidth = remainingWidth / 5;

      const monthHeaders = [
        "Sr. No.",
        "Name",
        "Father's Name",
        "Designation",
        "Day Present",
        "Day Extra",
        "Night Present",
        "Night Extra",
        "Total Duties",
      ];

      const monthTableBody = attendanceData.map((row, index) => {
        return [
          index + 1,
          row.name,
          row.fatherName,
          row.designation,
          row.monthDays,
          row.extraDuties,
          row.nightDays,
          row.nightExtraDuties,
          row.totalDuties,
        ];
      });

      autoTable(doc, {
        startY: tableStartY,
        margin: { left: margin, right: margin, top: margin, bottom: margin },
        head: [monthHeaders],
        body: monthTableBody,
        theme: "grid",
        showHead: "everyPage",
        headStyles: {
          fillColor: [255, 255, 255],
          textColor: [0, 0, 0],
          fontStyle: "bold",
          fontSize: 8,
          lineColor: [0, 0, 0],
          lineWidth: 0.3,
          cellPadding: { top: 2, bottom: 2, left: 1, right: 1 },
          halign: "center",
        },
        bodyStyles: {
          fontSize: 8,
          textColor: [0, 0, 0],
          lineColor: [0, 0, 0],
          lineWidth: 0.1,
          cellPadding: { top: 2, bottom: 2, left: 1, right: 1 },
          halign: "center",
        },
        columnStyles: {
          0: { cellWidth: srNoWidth, halign: "center" },
          1: { cellWidth: nameWidth, halign: "left" },
          2: { cellWidth: fatherNameWidth, halign: "left" },
          3: { cellWidth: designWidth, halign: "center" },
          4: { cellWidth: colWidth, halign: "center" },
          5: { cellWidth: colWidth, halign: "center" },
          6: { cellWidth: colWidth, halign: "center" },
          7: { cellWidth: colWidth, halign: "center" },
          8: { cellWidth: colWidth, halign: "center" },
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
    } else {
      const dayShiftData = attendanceData.filter(
        (row) => row.monthDays > 0 || row.extraDuties > 0,
      );
      const nightShiftData = attendanceData.filter(
        (row) => row.nightDays > 0 || row.nightExtraDuties > 0,
      );

      const dayColumnWidth = (remainingWidth - 15) / (totalDaysInRange + 3);
      const summaryWidth = dayColumnWidth * 1.8;

      const dayHeaders: string[] = [];
      if (useCustomDateRange && company) {
        let currentHeaderMonth = "";
        dateRange.forEach(({ day, monthName: dateMonthName }) => {
          if (dateMonthName !== currentHeaderMonth) {
            currentHeaderMonth = dateMonthName;
            dayHeaders.push(`${dateMonthName.substring(0, 3)}-${day}`);
          } else {
            dayHeaders.push(day.toString());
          }
        });
      } else {
        dayHeaders.push(...dateRange.map((date) => date.day.toString()));
      }

      let currentTableY = tableStartY;

      if (dayShiftData.length > 0) {
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text("Day Shift Table", margin, currentTableY);
        currentTableY += 4;

        const headers = [
          "Sr. No.",
          "Name",
          "Father's Name",
          "Designation",
          ...dayHeaders,
          "Day Present",
          "Extra Duties",
          "Total Duties",
        ];

        const tableBody = dayShiftData.map((row, index) => {
          const rowData: Array<string | number> = [
            index + 1,
            row.name,
            row.fatherName,
            row.designation,
          ];

          dateRange.forEach(({ day }) => {
            const isExtra = row.extraDutiesDays.includes(day);
            const isPresent = row.daysPresent.includes(day);
            if (isPresent && isExtra) rowData.push("PP");
            else if (isPresent || isExtra) rowData.push("P");
            else rowData.push("");
          });

          rowData.push(row.monthDays);
          rowData.push(row.extraDuties);
          rowData.push(row.monthDays + row.extraDuties);
          return rowData;
        });

        autoTable(doc, {
          startY: currentTableY,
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
            [4 + totalDaysInRange]: { cellWidth: summaryWidth, halign: "center" },
            [5 + totalDaysInRange]: { cellWidth: summaryWidth, halign: "center" },
            [6 + totalDaysInRange]: { cellWidth: summaryWidth, halign: "center" },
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
        currentTableY = (doc as any).lastAutoTable.finalY + 10;
      }

      if (nightShiftData.length > 0) {
        if (currentTableY + 20 > pageHeight - margin) {
          doc.addPage();
          currentTableY = drawHeader() + 5;
        }

        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.text("Night Shift Table", margin, currentTableY);
        currentTableY += 4;

        const headers = [
          "Sr. No.",
          "Name",
          "Father's Name",
          "Designation",
          ...dayHeaders,
          "Night Present",
          "Night Extra",
          "Total Duties",
        ];

        const tableBody = nightShiftData.map((row, index) => {
          const rowData: Array<string | number> = [
            index + 1,
            row.name,
            row.fatherName,
            row.designation,
          ];

          dateRange.forEach(({ day }) => {
            const isNightExtra = row.nightExtraDutiesDays.includes(day);
            const isNightPresent = row.nightDaysPresent.includes(day);
            if (isNightPresent && isNightExtra) rowData.push("PP");
            else if (isNightPresent || isNightExtra) rowData.push("P");
            else rowData.push("");
          });

          rowData.push(row.nightDays);
          rowData.push(row.nightExtraDuties);
          rowData.push(row.nightDays + row.nightExtraDuties);
          return rowData;
        });

        autoTable(doc, {
          startY: currentTableY,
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
            [4 + totalDaysInRange]: { cellWidth: summaryWidth, halign: "center" },
            [5 + totalDaysInRange]: { cellWidth: summaryWidth, halign: "center" },
            [6 + totalDaysInRange]: { cellWidth: summaryWidth, halign: "center" },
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
      }
    }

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
    const pdfArrayBuffer = doc.output("arraybuffer");
    const base64 = Buffer.from(pdfArrayBuffer).toString("base64");
    res.status(200).json({ fileName: filename, base64 });
  } catch {
    res.status(500).json({ message: "Failed to generate Attendance Muster PDF" });
  }
}
