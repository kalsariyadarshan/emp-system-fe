import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import { useRouter } from "next/router";
import Header from "../components/Header";
import { ProtectedRoute } from "../components/AuthGuard";
import { useAuth } from "../context/auth-context";
import { api } from "../config/axios.config";
import { clientCompanyAttendanceApi } from "../utils/client-company-attendance-api";
import type { ClientCompanyAttendance } from "../types/client-company-attendance";
import { clientCompanyApi } from "../utils/client-company-api";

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

interface EmployeeItem {
  id: string;
  name: string;
  employeeId?: string;
  post?: string;
  photo?: string;
  employeeType: "biodata" | "gunman";
}

interface CompanyOption {
  id: string;
  name: string;
  selectionType: string;
  enableCustomDateRange?: boolean;
  previousMonthDay?: number;
  currentMonthDay?: number;
}

const SELECTED_COMPANY_KEY = "SPACE_ID_KEY";

const toCleanId = (value: unknown) => String(value ?? "").trim();

const isValidId = (id: string) => {
  if (!id) return false;
  if (id === "undefined" || id === "null" || id === "{}") return false;
  if (id === "[object Object]") return false;
  if (/^\{.*\}$/.test(id)) return false;
  return true;
};

const toOptionalDayNumber = (value: unknown): number | undefined => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return undefined;
  const day = Math.trunc(parsed);
  if (day < 1 || day > 31) return undefined;
  return day;
};

const mapEmployee = (item: any): EmployeeItem => ({
  id: String(item.id),
  name: item.name || "Unknown",
  employeeId: item.employeeId,
  post: item.post,
  photo: item.photo,
  employeeType: item.employeeType === "gunman" ? "gunman" : "biodata",
});

const ClientCompanyGenerateAttendancePage: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = String(user?.role?.id || "") === "1";

  const attendanceId =
    typeof router.query.attendanceId === "string"
      ? router.query.attendanceId
      : "";
  const mode = typeof router.query.mode === "string" ? router.query.mode : "";
  const isEditMode = mode === "edit" && Boolean(attendanceId);

  const [selectedClientCompanyId, setSelectedClientCompanyId] = useState<
    string | null
  >(null);
  const [adminClientCompanies, setAdminClientCompanies] = useState<any[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [employeeSearchTerm, setEmployeeSearchTerm] = useState("");

  const [month, setMonth] = useState(MONTHS[new Date().getMonth()] || "January");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [days, setDays] = useState("");
  const [nightDays, setNightDays] = useState("");
  const [extraDuties, setExtraDuties] = useState("");
  const [nightExtraDuties, setNightExtraDuties] = useState("");
  const [daysPresent, setDaysPresent] = useState<number[]>([]);
  const [nightDaysPresent, setNightDaysPresent] = useState<number[]>([]);
  const [extraDutiesDays, setExtraDutiesDays] = useState<number[]>([]);
  const [nightExtraDutiesDays, setNightExtraDutiesDays] = useState<number[]>([]);

  const [existingAttendanceList, setExistingAttendanceList] = useState<
    ClientCompanyAttendance[]
  >([]);
  const [loadingExistingAttendance, setLoadingExistingAttendance] = useState(false);
  const [loadingEditData, setLoadingEditData] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const clientCompanyOptions = useMemo<CompanyOption[]>(() => {
    if (isAdmin) {
      return adminClientCompanies
        .map((company) => ({
          id: toCleanId(company?.id),
          name:
            company?.clientCompanyName ||
            company?.name ||
            company?.companyName,
          selectionType: String(
            company?.attendanceSelectionType || company?.type || "month",
          ).toLowerCase(),
          enableCustomDateRange: Boolean(company?.enableCustomDateRange),
          previousMonthDay: toOptionalDayNumber(company?.previousMonthDay),
          currentMonthDay: toOptionalDayNumber(company?.currentMonthDay),
        }))
        .filter((entry) => isValidId(entry.id))
        .map((entry) => ({
          ...entry,
          name: entry.name || `Client Company ${entry.id}`,
        }));
    }

    return (user?.clientCompanies || [])
      .map((entry) => ({
        id: toCleanId(
          entry?.clientCompany?.id ??
            (entry as any)?.clientCompanyId ??
            (entry as any)?.companyId ??
            (entry as any)?.id,
        ),
        name:
          (entry as any)?.clientCompany?.name ||
          (entry as any)?.clientCompany?.clientCompanyName ||
          (entry as any)?.clientCompany?.companyName ||
          (entry as any)?.clientCompanyName ||
          (entry as any)?.companyName ||
          (entry as any)?.name,
        selectionType: String(
          (entry as any)?.clientCompany?.attendanceSelectionType ||
            (entry as any)?.type ||
            "month",
        ).toLowerCase(),
        enableCustomDateRange: Boolean(
          (entry as any)?.clientCompany?.enableCustomDateRange,
        ),
        previousMonthDay: toOptionalDayNumber(
          (entry as any)?.clientCompany?.previousMonthDay,
        ),
        currentMonthDay: toOptionalDayNumber(
          (entry as any)?.clientCompany?.currentMonthDay,
        ),
      }))
      .filter((entry) => isValidId(entry.id))
      .map((entry) => ({
        ...entry,
        name: entry.name || `Client Company ${entry.id}`,
      }));
  }, [adminClientCompanies, isAdmin, user?.clientCompanies]);

  const selectedClientCompany = useMemo(
    () =>
      clientCompanyOptions.find(
        (item) => item.id === String(selectedClientCompanyId || ""),
      ) || null,
    [clientCompanyOptions, selectedClientCompanyId],
  );

  const selectedType = selectedClientCompany?.selectionType || "month";
  const isDaySelectionType = selectedType.includes("day");
  const hasClientCompanies = clientCompanyOptions.length > 0;

  useEffect(() => {
    const loadAdminCompanies = async () => {
      if (!isAdmin) {
        setAdminClientCompanies([]);
        return;
      }
      try {
        const response = await clientCompanyApi.getAll({
          page: 1,
          limit: 1000,
          sortBy: "createdAt",
          sortOrder: "desc",
        });
        setAdminClientCompanies(Array.isArray(response?.data) ? response.data : []);
      } catch {
        setAdminClientCompanies([]);
      }
    };
    void loadAdminCompanies();
  }, [isAdmin]);

  const years = useMemo(
    () =>
      Array.from({ length: 11 }, (_, index) =>
        String(new Date().getFullYear() - 5 + index),
      ),
    [],
  );

  const daysInMonth = useMemo(() => {
    const monthIndex = MONTHS.indexOf(month);
    return new Date(Number(year), monthIndex + 1, 0).getDate();
  }, [month, year]);

  const dateRange = useMemo(() => {
    const monthIndex = MONTHS.indexOf(month);
    if (monthIndex === -1) {
      return [] as Array<{ day: number; label: string }>;
    }
    const prevMonthIndex = monthIndex === 0 ? 11 : monthIndex - 1;
    const prevMonthName = MONTHS[prevMonthIndex] || "";
    const prevMonthYear = monthIndex === 0 ? Number(year) - 1 : Number(year);

    if (
      selectedClientCompany?.enableCustomDateRange &&
      selectedClientCompany.previousMonthDay !== undefined &&
      selectedClientCompany.currentMonthDay !== undefined
    ) {
      const prevMonthDays = new Date(prevMonthYear, prevMonthIndex + 1, 0).getDate();
      const prevStart = Math.min(
        Math.max(selectedClientCompany.previousMonthDay, 1),
        prevMonthDays,
      );
      const currentEnd = Math.min(
        Math.max(selectedClientCompany.currentMonthDay, 1),
        daysInMonth,
      );
      return [
        ...Array.from(
          { length: prevMonthDays - prevStart + 1 },
          (_, index) => {
            const day = prevStart + index;
            return { day, label: `${prevMonthName.substring(0, 3)}-${day}` };
          },
        ),
        ...Array.from({ length: currentEnd }, (_, index) => {
          const day = index + 1;
          return { day, label: String(day) };
        }),
      ];
    }

    return Array.from({ length: daysInMonth }, (_, index) => {
      const day = index + 1;
      return { day, label: String(day) };
    });
  }, [daysInMonth, month, selectedClientCompany, year]);

  const uniqueDateDays = useMemo(
    () => Array.from(new Set(dateRange.map(({ day }) => day))).sort((a, b) => a - b),
    [dateRange],
  );

  const selectedEmployee = useMemo(
    () => employees.find((item) => item.id === selectedEmployeeId) || null,
    [employees, selectedEmployeeId],
  );

  const filteredEmployees = useMemo(() => {
    const term = employeeSearchTerm.trim().toLowerCase();
    if (!term) return employees;
    return employees.filter((item) => {
      const name = (item.name || "").toLowerCase();
      const empId = (item.employeeId || "").toLowerCase();
      const type = (item.employeeType || "").toLowerCase();
      return name.includes(term) || empId.includes(term) || type.includes(term);
    });
  }, [employees, employeeSearchTerm]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedCompanyId = localStorage.getItem(SELECTED_COMPANY_KEY);
    if (!clientCompanyOptions.length) {
      setSelectedClientCompanyId(null);
      return;
    }
    const validSaved =
      !!savedCompanyId &&
      clientCompanyOptions.some((item) => item.id === savedCompanyId);
    const fallback = validSaved ? String(savedCompanyId) : clientCompanyOptions[0]!.id;
    setSelectedClientCompanyId(fallback);
    if (savedCompanyId !== fallback) {
      localStorage.setItem(SELECTED_COMPANY_KEY, fallback);
    }
  }, [clientCompanyOptions]);

  const loadEmployees = useCallback(async (companyId: string) => {
    setLoadingEmployees(true);
    try {
      const response = await api.get(`/client-company/${companyId}/employees`);
      const data = Array.isArray(response?.data) ? response.data : [];
      const mapped = data.map(mapEmployee);
      setEmployees(mapped);
      setSelectedEmployeeId((current) => {
        if (current && mapped.some((item) => item.id === current)) return current;
        return "";
      });
    } catch {
      setEmployees([]);
      setSelectedEmployeeId("");
    } finally {
      setLoadingEmployees(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedClientCompanyId) {
      setEmployees([]);
      setSelectedEmployeeId("");
      return;
    }
    void loadEmployees(selectedClientCompanyId);
  }, [selectedClientCompanyId, loadEmployees]);

  useEffect(() => {
    setDaysPresent((current) =>
      current.filter((day) => uniqueDateDays.includes(day)),
    );
    setNightDaysPresent((current) =>
      current.filter((day) => uniqueDateDays.includes(day)),
    );
    setExtraDutiesDays((current) =>
      current.filter((day) => uniqueDateDays.includes(day)),
    );
    setNightExtraDutiesDays((current) =>
      current.filter((day) => uniqueDateDays.includes(day)),
    );
  }, [uniqueDateDays]);

  const loadExistingAttendance = useCallback(
    async (employeeId: string, companyId: string) => {
      try {
        setLoadingExistingAttendance(true);
        const response = await clientCompanyAttendanceApi.getAll({
          page: 1,
          limit: 1000,
          biodataId: employeeId,
          clientCompanyId: companyId,
          sortBy: "createdAt",
          sortOrder: "desc",
        });
        setExistingAttendanceList(Array.isArray(response.data) ? response.data : []);
      } catch {
        setExistingAttendanceList([]);
      } finally {
        setLoadingExistingAttendance(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!selectedEmployee?.id || !selectedClientCompanyId) {
      setExistingAttendanceList([]);
      return;
    }
    void loadExistingAttendance(selectedEmployee.id, selectedClientCompanyId);
  }, [selectedEmployee?.id, selectedClientCompanyId, loadExistingAttendance]);

  useEffect(() => {
    const loadForEdit = async () => {
      if (!isEditMode || !attendanceId) return;
      try {
        setLoadingEditData(true);
        const item = await clientCompanyAttendanceApi.getById(attendanceId);
        if (!item) return;

        const editMonth = item.month ? String(item.month) : month;
        const editYear = item.year ? String(item.year) : year;
        setMonth(editMonth);
        setYear(editYear);
        setSelectedEmployeeId(String(item.biodataId || ""));

        const targetCompanyId =
          String(selectedClientCompanyId || "") ||
          String(item.groups?.[0]?.clientCompanyId || "");
        const group = (item.groups || []).find(
          (entry) => String(entry.clientCompanyId) === targetCompanyId,
        );

        setDays(String(group?.days ?? item.totalDays ?? 0));
        setNightDays(String((group as any)?.nightDays ?? 0));
        setExtraDuties(String(group?.extraDuties ?? item.totalExtraDuties ?? 0));
        setNightExtraDuties(String((group as any)?.nightExtraDuties ?? 0));
        const groupDaysPresent = Array.isArray(group?.daysPresent)
          ? group?.daysPresent ?? []
          : [];
        const groupExtraDutiesDays = Array.isArray(group?.extraDutiesDays)
          ? group?.extraDutiesDays ?? []
          : [];
        setDaysPresent(
          groupDaysPresent.map(Number).filter((day) => day > 0),
        );
        setNightDaysPresent(
          ((group as any)?.nightDaysPresent || []).map(Number).filter((day: any) => day > 0),
        );
        setExtraDutiesDays(
          groupExtraDutiesDays.map(Number).filter((day) => day > 0),
        );
        setNightExtraDutiesDays(
          ((group as any)?.nightExtraDutiesDays || []).map(Number).filter((day: any) => day > 0),
        );
      } catch {
        setError("Failed to load attendance data for edit.");
      } finally {
        setLoadingEditData(false);
      }
    };
    void loadForEdit();
  }, [attendanceId, isEditMode, selectedClientCompanyId, month, year]);

  const duplicateAttendance = existingAttendanceList.find(
    (item) =>
      item.id !== attendanceId &&
      item.month === month &&
      Number(item.year) === Number(year),
  );

  const toggleDay = (
    value: number,
    selectedValues: number[],
    setValues: React.Dispatch<React.SetStateAction<number[]>>,
  ) => {
    if (selectedValues.includes(value)) {
      setValues(selectedValues.filter((day) => day !== value));
      return;
    }
    setValues([...selectedValues, value].sort((a, b) => a - b));
  };

  const submitAttendance = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!selectedClientCompanyId) {
      setError("Select client company first.");
      return;
    }
    if (!selectedEmployee) {
      setError("Select employee first.");
      return;
    }

    const totalDaysCount = isDaySelectionType
      ? daysPresent.length + nightDaysPresent.length
      : Number(days || 0) + Number(nightDays || 0);
    const totalExtraCount = isDaySelectionType
      ? extraDutiesDays.length + nightExtraDutiesDays.length
      : Number(extraDuties || 0) + Number(nightExtraDuties || 0);

    if (!isDaySelectionType && totalDaysCount <= 0) {
      setError("Please enter valid days.");
      return;
    }
    if (duplicateAttendance) {
      setError("For this employee and month attendance already exists.");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        biodataId: selectedEmployee.id,
        month,
        year: Number(year),
        groups: [
          {
            clientCompanyId: selectedClientCompanyId,
            designation: selectedEmployee.post || "Employee",
            designationAmount: "0",
            days: totalDaysCount,
            extraDuties: totalExtraCount,
            ...(isDaySelectionType
              ? {
                  daysPresent,
                  nightDaysPresent,
                  extraDutiesDays,
                  nightExtraDutiesDays,
                }
              : {
                  days: Number(days || 0),
                  nightDays: Number(nightDays || 0),
                  extraDuties: Number(extraDuties || 0),
                  nightExtraDuties: Number(nightExtraDuties || 0),
                }),
          },
        ],
        totalDays: totalDaysCount,
        totalExtraDuties: totalExtraCount,
      };

      if (isEditMode) {
        await clientCompanyAttendanceApi.update(attendanceId, payload);
        setSuccess("Attendance updated successfully.");
      } else {
        await clientCompanyAttendanceApi.create(payload);
        setSuccess("Attendance saved successfully.");
      }
      setTimeout(() => {
        router.push("/client-company-attendance-list");
      }, 1500);
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        `Failed to ${isEditMode ? "update" : "add"} attendance.`;
      setError(Array.isArray(message) ? message[0] : String(message));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProtectedRoute>
      {!isAdmin && !hasClientCompanies ? (
        <div className="flex min-h-screen items-center justify-center bg-gray-50">
          <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-md">
            <h1 className="mb-2 text-2xl font-bold text-gray-900">Access Denied</h1>
            <p className="text-gray-600">
              You have no allotted client company. Please contact admin.
            </p>
          </div>
        </div>
      ) : (
      <div className="min-h-screen bg-gray-50">
        <Header currentPage="client-company-attendance-list" />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => router.push("/client-company-attendance-list")}
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Attendance List
          </button>

          <div className="rounded-lg bg-white p-5 shadow">
            <h1 className="text-2xl font-bold text-gray-900">
              {isEditMode ? "Edit Client Company Attendance" : "Add Client Company Attendance"}
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Company: {selectedClientCompany?.name || "-"} ({selectedType})
            </p>

            {error && (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}
            {success && (
              <div className="mb-4 rounded-lg bg-green-50 p-4 text-sm text-green-700 shadow-sm">
                {success}
              </div>
            )}

            <form onSubmit={submitAttendance} className="mt-4 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Select Employee
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    value={employeeSearchTerm}
                    onChange={(event) => setEmployeeSearchTerm(event.target.value)}
                    placeholder="Search added employee"
                    className="w-full rounded-md border border-gray-300 py-2 pl-9 pr-3"
                  />
                </div>
                <div className="mt-2 max-h-48 overflow-auto rounded-md border border-gray-200">
                  {loadingEmployees ? (
                    <div className="px-3 py-2 text-sm text-gray-500">Loading employees...</div>
                  ) : filteredEmployees.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-gray-500">No employee available</div>
                  ) : (
                    filteredEmployees.map((item) => {
                      const selected = selectedEmployeeId === item.id;
                      return (
                        <button
                          key={`${item.employeeType}:${item.id}`}
                          type="button"
                          onClick={() => setSelectedEmployeeId(item.id)}
                          className={`flex w-full items-center justify-between border-b border-gray-100 px-3 py-2 text-left last:border-b-0 ${
                            selected ? "bg-blue-50" : "hover:bg-gray-50"
                          }`}
                        >
                          <span>
                            <span className="block font-medium text-gray-900">{item.name}</span>
                            <span className="block text-sm text-gray-500">
                              {item.employeeId ? `ID: ${item.employeeId}` : "ID: -"} •{" "}
                              {item.employeeType}
                            </span>
                          </span>
                          {selected ? (
                            <span className="rounded bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">
                              Selected
                            </span>
                          ) : null}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {selectedEmployee && (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                  <div className="flex items-center gap-3">
                    {selectedEmployee.photo ? (
                      <img
                        src={selectedEmployee.photo}
                        alt={selectedEmployee.name}
                        className="h-16 w-16 rounded-full border border-gray-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-lg font-semibold text-gray-700">
                        {selectedEmployee.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="font-semibold text-gray-900">{selectedEmployee.name}</div>
                      <div className="text-sm text-gray-500">
                        {selectedEmployee.employeeId
                          ? `ID: ${selectedEmployee.employeeId} • `
                          : ""}
                        Type: {selectedEmployee.employeeType}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {selectedEmployee && (
                <div className="rounded-lg border border-gray-200">
                  <div className="border-b border-gray-200 px-3 py-2 text-sm font-semibold text-gray-900">
                    Already Added Attendance
                  </div>
                  {loadingExistingAttendance ? (
                    <div className="px-3 py-2 text-sm text-gray-500">
                      Loading attendance records...
                    </div>
                  ) : existingAttendanceList.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-gray-500">
                      No previous attendance found
                    </div>
                  ) : (
                    <div className="max-h-40 overflow-auto">
                      {existingAttendanceList.map((attendance) => (
                        <div
                          key={attendance.id}
                          className="flex items-center justify-between border-b border-gray-100 px-3 py-2 last:border-b-0"
                        >
                          <div className="text-sm text-gray-900">
                            {attendance.month} {attendance.year}
                          </div>
                          <div className="text-xs text-gray-500">
                            Days: {attendance.totalDays || 0} | Extra:{" "}
                            {attendance.totalExtraDuties || 0}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Month</label>
                  <select
                    value={month}
                    onChange={(event) => setMonth(event.target.value)}
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2"
                  >
                    {MONTHS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Year</label>
                  <select
                    value={year}
                    onChange={(event) => setYear(event.target.value)}
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2"
                  >
                    {years.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedEmployee && duplicateAttendance && (
                <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  For this employee and month attendance already exists.
                </div>
              )}

              {!isDaySelectionType ? (
                  <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Day Days
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={days}
                          onChange={(e) => setDays(e.target.value.replace(/[^0-9]/g, ""))}
                          placeholder="0"
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Day Extra Duties
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={extraDuties}
                          onChange={(e) =>
                            setExtraDuties(e.target.value.replace(/[^0-9]/g, ""))
                          }
                          placeholder="0"
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Night Days
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={nightDays}
                          onChange={(e) =>
                            setNightDays(e.target.value.replace(/[^0-9]/g, ""))
                          }
                          placeholder="0"
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Night Extra Duties
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={nightExtraDuties}
                          onChange={(e) =>
                            setNightExtraDuties(e.target.value.replace(/[^0-9]/g, ""))
                          }
                          placeholder="0"
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-gray-700">
                      Days Present ({daysPresent.length})
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setDaysPresent(
                          daysPresent.length === uniqueDateDays.length
                            ? []
                            : [...uniqueDateDays],
                        )
                      }
                      className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white"
                    >
                      {daysPresent.length === uniqueDateDays.length ? "Clear All" : "Select All"}
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-2 sm:grid-cols-10 md:grid-cols-12">
                    {dateRange.map(({ day, label }, idx) => {
                      const selected = daysPresent.includes(day);
                      return (
                        <button
                          key={`present-${label}-${idx}`}
                          type="button"
                          onClick={() => toggleDay(day, daysPresent, setDaysPresent)}
                          className={`rounded-md border px-2 py-1 text-sm ${
                            selected
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-gray-300 text-gray-700"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-4">
                    <p className="text-sm font-medium text-gray-700">
                      Night Days Present ({nightDaysPresent.length})
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setNightDaysPresent(
                          nightDaysPresent.length === uniqueDateDays.length
                            ? []
                            : [...uniqueDateDays],
                        )
                      }
                      className="rounded-md bg-blue-800 px-3 py-1.5 text-xs font-medium text-white"
                    >
                      {nightDaysPresent.length === uniqueDateDays.length ? "Clear All" : "Select All"}
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-2 sm:grid-cols-10 md:grid-cols-12">
                    {dateRange.map(({ day, label }, idx) => {
                      const selected = nightDaysPresent.includes(day);
                      return (
                        <button
                          key={`night-present-${label}-${idx}`}
                          type="button"
                          onClick={() => toggleDay(day, nightDaysPresent, setNightDaysPresent)}
                          className={`rounded-md border px-2 py-1 text-sm ${
                            selected
                              ? "border-blue-800 bg-blue-800 text-white"
                              : "border-gray-300 text-gray-700"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-4">
                    <p className="text-sm font-medium text-gray-700">
                      Extra Duty Dates ({extraDutiesDays.length})
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setExtraDutiesDays(
                          extraDutiesDays.length === uniqueDateDays.length
                            ? []
                            : [...uniqueDateDays],
                        )
                      }
                      className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white"
                    >
                      {extraDutiesDays.length === uniqueDateDays.length ? "Clear All" : "Select All"}
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-2 sm:grid-cols-10 md:grid-cols-12">
                    {dateRange.map(({ day, label }, idx) => {
                      const selected = extraDutiesDays.includes(day);
                      return (
                        <button
                          key={`extra-${label}-${idx}`}
                          type="button"
                          onClick={() =>
                            toggleDay(day, extraDutiesDays, setExtraDutiesDays)
                          }
                          className={`rounded-md border px-2 py-1 text-sm ${
                            selected
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-gray-300 text-gray-700"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-4">
                    <p className="text-sm font-medium text-gray-700">
                      Night Extra Duty Dates ({nightExtraDutiesDays.length})
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setNightExtraDutiesDays(
                          nightExtraDutiesDays.length === uniqueDateDays.length
                            ? []
                            : [...uniqueDateDays],
                        )
                      }
                      className="rounded-md bg-emerald-800 px-3 py-1.5 text-xs font-medium text-white"
                    >
                      {nightExtraDutiesDays.length === uniqueDateDays.length ? "Clear All" : "Select All"}
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-2 sm:grid-cols-10 md:grid-cols-12">
                    {dateRange.map(({ day, label }, idx) => {
                      const selected = nightExtraDutiesDays.includes(day);
                      return (
                        <button
                          key={`night-extra-${label}-${idx}`}
                          type="button"
                          onClick={() => toggleDay(day, nightExtraDutiesDays, setNightExtraDutiesDays)}
                          className={`rounded-md border px-2 py-1 text-sm ${
                            selected
                              ? "border-emerald-800 bg-emerald-800 text-white"
                              : "border-gray-300 text-gray-700"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={
                  submitting ||
                  loadingEmployees ||
                  loadingEditData ||
                  !selectedEmployeeId
                }
                className="w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting
                  ? "Saving..."
                  : isEditMode
                    ? "Update Attendance"
                    : "Save Attendance"}
              </button>
            </form>
          </div>
        </main>
      </div>
      )}
    </ProtectedRoute>
  );
};

export default ClientCompanyGenerateAttendancePage;
