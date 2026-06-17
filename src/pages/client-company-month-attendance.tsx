import React, { useCallback, useEffect, useMemo, useState } from "react";
import Header from "../components/Header";
import { ProtectedRoute } from "../components/AuthGuard";
import { useAuth } from "../context/auth-context";
import { api } from "../config/axios.config";
import { clientCompanyApi } from "../utils/client-company-api";

interface EmployeeItem {
  id: string;
  name: string;
  employeeId?: string;
  photo?: string;
  employeeType: "biodata" | "gunman";
}

interface CompanyOption {
  id: string;
  name: string;
  selectionType: string;
}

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

const SELECTED_COMPANY_KEY = "SPACE_ID_KEY";

const toCleanId = (value: unknown) => String(value ?? "").trim();

const isValidId = (id: string) => {
  if (!id) return false;
  if (id === "undefined" || id === "null" || id === "{}") return false;
  if (id === "[object Object]") return false;
  if (/^\{.*\}$/.test(id)) return false;
  return true;
};

const normalizeSelectionType = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]/g, "");

const isMonthSelectionType = (value: unknown) => {
  const normalized = normalizeSelectionType(value);
  return (
    normalized === "month" ||
    normalized === "months" ||
    normalized === "monthly" ||
    normalized === "monthwise"
  );
};

const parseCount = (value: string) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.min(31, Math.trunc(parsed)));
};

const mapToNumbers = (values: Record<string, string>) => {
  const next: Record<string, number> = {};
  Object.keys(values).forEach((id) => {
    next[id] = parseCount(values[id] || "0");
  });
  return next;
};

const isSameNumberMap = (a: Record<string, number>, b: Record<string, number>) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of Array.from(keys)) {
    if (Number(a[key] || 0) !== Number(b[key] || 0)) {
      return false;
    }
  }
  return true;
};

const ChevronIcon: React.FC<{ direction: "left" | "right" }> = ({ direction }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="h-5 w-5"
    aria-hidden="true"
  >
    <path
      d={direction === "left" ? "M15 18L9 12L15 6" : "M9 18L15 12L9 6"}
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ClientCompanyMonthAttendancePage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = String(user?.role?.id || "") === "1";

  const [selectedClientCompanyId, setSelectedClientCompanyId] = useState<
    string | null
  >(null);
  const [adminClientCompanies, setAdminClientCompanies] = useState<any[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [loadingValues, setLoadingValues] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedMonthDate, setSelectedMonthDate] = useState<Date>(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [monthDaysMap, setMonthDaysMap] = useState<Record<string, string>>({});
  const [nightMonthDaysMap, setNightMonthDaysMap] = useState<Record<string, string>>({});
  const [extraDutiesMap, setExtraDutiesMap] = useState<Record<string, string>>({});
  const [nightExtraDutiesMap, setNightExtraDutiesMap] = useState<Record<string, string>>({});

  const [initialMonthDaysMap, setInitialMonthDaysMap] = useState<
    Record<string, number>
  >({});
  const [initialNightMonthDaysMap, setInitialNightMonthDaysMap] = useState<
    Record<string, number>
  >({});
  const [initialExtraDutiesMap, setInitialExtraDutiesMap] = useState<
    Record<string, number>
  >({});
  const [initialNightExtraDutiesMap, setInitialNightExtraDutiesMap] = useState<
    Record<string, number>
  >({});

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedMonth = MONTHS[selectedMonthDate.getMonth()] ?? "January";
  const selectedYear = selectedMonthDate.getFullYear();

  const clientCompanyOptions = useMemo<CompanyOption[]>(() => {
    const fromAdmin = adminClientCompanies
      .map((company) => ({
        id: toCleanId(company?.id),
        name:
          company?.clientCompanyName ||
          company?.name ||
          company?.companyName,
        selectionType: String(
          company?.attendanceSelectionType || company?.type || "month",
        ).toLowerCase(),
      }))
      .filter((entry) => isValidId(entry.id))
      .filter((entry) => isMonthSelectionType(entry.selectionType))
      .map((entry) => ({
        ...entry,
        name: entry.name || `Client Company ${entry.id}`,
      }));
    if (isAdmin) return fromAdmin;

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
      }))
      .filter((entry) => isValidId(entry.id))
      .filter((entry) => isMonthSelectionType(entry.selectionType))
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

  const hasClientCompanies = clientCompanyOptions.length > 0;
  const hasValidSelectedCompany =
    !!selectedClientCompanyId &&
    clientCompanyOptions.some((item) => item.id === selectedClientCompanyId);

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
      setEmployees(
        data.map((item: any) => ({
          id: String(item.id),
          name: item.name || "Unknown",
          employeeId: item.employeeId,
          photo: item.photo,
          employeeType: item.employeeType === "gunman" ? "gunman" : "biodata",
        })),
      );
    } catch {
      setEmployees([]);
    } finally {
      setLoadingEmployees(false);
    }
  }, []);

  const loadExistingValues = useCallback(
    async (companyId: string, month: string, year: number) => {
      setLoadingValues(true);
      try {
        const response = await api.get("/client-company-attendance/bulk-monthly", {
          params: { clientCompanyId: companyId, month, year },
        });
        const entries = Array.isArray(response?.data?.employees)
          ? response.data.employees
          : [];
        const monthMap: Record<string, string> = {};
        const nightMonthMap: Record<string, string> = {};
        const extraMap: Record<string, string> = {};
        const nightExtraMap: Record<string, string> = {};

        const monthInitial: Record<string, number> = {};
        const nightMonthInitial: Record<string, number> = {};
        const extraInitial: Record<string, number> = {};
        const nightExtraInitial: Record<string, number> = {};

        entries.forEach((entry: any) => {
          const id = String(entry?.employeeId || "");
          if (!id) return;
          const days = parseCount(String(entry?.days ?? "0"));
          const nightDays = parseCount(String(entry?.nightDays ?? "0"));
          const extra = parseCount(String(entry?.extraDuties ?? "0"));
          const nightExtra = parseCount(String(entry?.nightExtraDuties ?? "0"));

          monthMap[id] = String(days);
          nightMonthMap[id] = String(nightDays);
          extraMap[id] = String(extra);
          nightExtraMap[id] = String(nightExtra);

          monthInitial[id] = days;
          nightMonthInitial[id] = nightDays;
          extraInitial[id] = extra;
          nightExtraInitial[id] = nightExtra;
        });

        setMonthDaysMap(monthMap);
        setNightMonthDaysMap(nightMonthMap);
        setExtraDutiesMap(extraMap);
        setNightExtraDutiesMap(nightExtraMap);
        setInitialMonthDaysMap(monthInitial);
        setInitialNightMonthDaysMap(nightMonthInitial);
        setInitialExtraDutiesMap(extraInitial);
        setInitialNightExtraDutiesMap(nightExtraInitial);
      } catch {
        setMonthDaysMap({});
        setExtraDutiesMap({});
        setInitialMonthDaysMap({});
        setInitialExtraDutiesMap({});
      } finally {
        setLoadingValues(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!selectedClientCompanyId) {
      setEmployees([]);
      return;
    }
    void loadEmployees(selectedClientCompanyId);
  }, [selectedClientCompanyId, loadEmployees]);

  useEffect(() => {
    if (!selectedClientCompanyId) {
      setMonthDaysMap({});
      setNightMonthDaysMap({});
      setExtraDutiesMap({});
      setNightExtraDutiesMap({});
      setInitialMonthDaysMap({});
      setInitialNightMonthDaysMap({});
      setInitialExtraDutiesMap({});
      setInitialNightExtraDutiesMap({});
      return;
    }
    void loadExistingValues(selectedClientCompanyId, selectedMonth, selectedYear);
  }, [selectedClientCompanyId, selectedMonth, selectedYear, loadExistingValues]);

  const changeMonth = (delta: number) => {
    setSelectedMonthDate((current) => {
      const next = new Date(current);
      next.setMonth(current.getMonth() + delta);
      return new Date(next.getFullYear(), next.getMonth(), 1);
    });
  };

  const setEmployeeValue = (
    type: "month" | "nightMonth" | "extra" | "nightExtra",
    employeeId: string,
    rawValue: string,
  ) => {
    const sanitized = rawValue.replace(/[^0-9]/g, "");
    if (type === "month") {
      setMonthDaysMap((prev) => ({ ...prev, [employeeId]: sanitized }));
      return;
    }
    if (type === "nightMonth") {
      setNightMonthDaysMap((prev) => ({ ...prev, [employeeId]: sanitized }));
      return;
    }
    if (type === "extra") {
      setExtraDutiesMap((prev) => ({ ...prev, [employeeId]: sanitized }));
      return;
    }
    setNightExtraDutiesMap((prev) => ({ ...prev, [employeeId]: sanitized }));
  };

  const hasSelectionChanges = useMemo(() => {
    const currentMonth = mapToNumbers(monthDaysMap);
    const currentNightMonth = mapToNumbers(nightMonthDaysMap);
    const currentExtra = mapToNumbers(extraDutiesMap);
    const currentNightExtra = mapToNumbers(nightExtraDutiesMap);
    return (
      !isSameNumberMap(currentMonth, initialMonthDaysMap) ||
      !isSameNumberMap(currentNightMonth, initialNightMonthDaysMap) ||
      !isSameNumberMap(currentExtra, initialExtraDutiesMap) ||
      !isSameNumberMap(currentNightExtra, initialNightExtraDutiesMap)
    );
  }, [
    monthDaysMap,
    nightMonthDaysMap,
    extraDutiesMap,
    nightExtraDutiesMap,
    initialMonthDaysMap,
    initialNightMonthDaysMap,
    initialExtraDutiesMap,
    initialNightExtraDutiesMap,
  ]);

  const handleSave = async () => {
    if (!selectedClientCompanyId) return;
    try {
      setError(null);
      setSuccess(null);
      setSaving(true);
      await api.post("/client-company-attendance/bulk-monthly", {
        clientCompanyId: selectedClientCompanyId,
        month: selectedMonth,
        year: selectedYear,
        employees: employees.map((employee) => ({
          employeeId: employee.id,
          days: parseCount(monthDaysMap[employee.id] || "0"),
          nightDays: parseCount(nightMonthDaysMap[employee.id] || "0"),
          extraDuties: parseCount(extraDutiesMap[employee.id] || "0"),
          nightExtraDuties: parseCount(nightExtraDutiesMap[employee.id] || "0"),
        })),
      });
      await loadExistingValues(selectedClientCompanyId, selectedMonth, selectedYear);
      setSuccess("Month attendance saved successfully.");
      setTimeout(() => setSuccess(null), 5000);
    } catch (error: any) {
      setError(error?.response?.data?.message || "Failed to save month attendance.");
      setTimeout(() => setError(null), 5000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProtectedRoute>
      {!hasClientCompanies ? (
        <div className="flex min-h-screen items-center justify-center bg-gray-50">
          <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-md">
            <h1 className="mb-2 text-2xl font-bold text-gray-900">
              No Month Type Client Company
            </h1>
            <p className="text-gray-600">
              This screen is available only for client company attendance type "month".
            </p>
          </div>
        </div>
      ) : (
        <div className="min-h-screen bg-gray-50">
          <Header currentPage="client-company-month-attendance" />
          <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
            {!hasValidSelectedCompany ? (
              <div className="rounded-lg bg-white p-8 text-center shadow">
                <h1 className="text-xl font-semibold text-gray-900">
                  Select Client Company
                </h1>
                <p className="mt-2 text-gray-600">
                  Please select a client company from profile to continue.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-5 rounded-xl bg-white p-5 shadow-sm">
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_320px] lg:items-end">
                    <div>
                      <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                        Month Attendance
                      </h1>
                      <p className="mt-1 text-sm font-medium text-gray-600">
                        {selectedClientCompany?.name || "-"}
                      </p>
                    </div>
                    <select
                      value={String(selectedClientCompanyId || "")}
                      onChange={(event) => {
                        const nextCompanyId = String(event.target.value || "");
                        if (!nextCompanyId) return;
                        setSelectedClientCompanyId(nextCompanyId);
                        localStorage.setItem(SELECTED_COMPANY_KEY, nextCompanyId);
                      }}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                      {clientCompanyOptions.map((company) => (
                        <option key={company.id} value={company.id}>
                          {company.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mt-4 grid grid-cols-[52px_1fr_52px] items-center rounded-xl border border-gray-200 bg-gray-50 p-3">
                    <button
                      type="button"
                      onClick={() => changeMonth(-1)}
                      className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm transition hover:bg-blue-700"
                    >
                      <ChevronIcon direction="left" />
                    </button>
                    <div className="mx-3 rounded-lg bg-white px-3 py-3 text-center shadow-sm">
                      <div className="text-base font-semibold text-gray-900">
                        {selectedMonth} {selectedYear}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => changeMonth(1)}
                      className="ml-auto flex h-11 w-11 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm transition hover:bg-blue-700"
                    >
                      <ChevronIcon direction="right" />
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="mb-4 rounded-lg bg-red-50 p-4 text-sm text-red-700 shadow-sm">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="mb-4 rounded-lg bg-green-50 p-4 text-sm text-green-700 shadow-sm">
                    {success}
                  </div>
                )}

                {loadingEmployees || loadingValues ? (
                  <div className="rounded-lg bg-white p-8 text-center text-gray-500 shadow">
                    Loading data...
                  </div>
                ) : employees.length === 0 ? (
                  <div className="rounded-lg bg-white p-8 text-center text-gray-500 shadow">
                    No employees available for this client company.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
                    <div className="min-w-[700px]">
                      <div className="grid grid-cols-[1fr_130px_130px_130px_130px] gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3 text-[10px] font-semibold text-gray-700">
                        <div>Employee</div>
                        <div className="text-center">Day Month Days</div>
                        <div className="text-center">Day Extra Duties</div>
                        <div className="text-center">Night Month Days</div>
                        <div className="text-center">Night Extra Duties</div>
                      </div>
                      <div className="max-h-[66vh] overflow-y-auto">
                        {employees.map((employee) => (
                          <div
                            key={`${employee.employeeType}:${employee.id}`}
                            className="grid grid-cols-[1fr_130px_130px_130px_130px] gap-3 border-b border-gray-100 px-4 py-3"
                          >
                            <div className="flex items-center gap-3">
                              {employee.photo ? (
                                <img
                                  src={employee.photo}
                                  alt={employee.name}
                                  className="h-10 w-10 rounded-full border border-gray-200 object-cover"
                                />
                              ) : (
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-sm font-semibold text-gray-700">
                                  {(employee.name || "?").charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <div className="font-medium text-gray-900">
                                  {employee.name}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {employee.employeeId
                                    ? `ID: ${employee.employeeId}`
                                    : "ID: -"}{" "}
                                  | {employee.employeeType}
                                </div>
                              </div>
                            </div>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={monthDaysMap[employee.id] || ""}
                              onChange={(event) =>
                                setEmployeeValue("month", employee.id, event.target.value)
                              }
                              placeholder="0"
                              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-center outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                            <input
                              type="text"
                              inputMode="numeric"
                              value={extraDutiesMap[employee.id] || ""}
                              onChange={(event) =>
                                setEmployeeValue("extra", employee.id, event.target.value)
                              }
                              placeholder="0"
                              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-center outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                            <input
                              type="text"
                              inputMode="numeric"
                              value={nightMonthDaysMap[employee.id] || ""}
                              onChange={(event) =>
                                setEmployeeValue("nightMonth", employee.id, event.target.value)
                              }
                              placeholder="0"
                              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-center outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                            <input
                              type="text"
                              inputMode="numeric"
                              value={nightExtraDutiesMap[employee.id] || ""}
                              onChange={(event) =>
                                setEmployeeValue("nightExtra", employee.id, event.target.value)
                              }
                              placeholder="0"
                              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-center outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {hasSelectionChanges ? (
                  <div className="sticky bottom-5 mt-5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => void handleSave()}
                      disabled={saving || loadingEmployees || loadingValues}
                      className="w-full sm:w-auto rounded-lg bg-blue-600 px-7 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                    >
                      {saving ? "Saving..." : "Save"}
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </main>
        </div>
      )}
    </ProtectedRoute>
  );
};

export default ClientCompanyMonthAttendancePage;
