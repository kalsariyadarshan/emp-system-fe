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

const isDaySelectionType = (value: unknown) => {
  const normalized = normalizeSelectionType(value);
  return (
    normalized === "day" ||
    normalized === "days" ||
    normalized === "daywise" ||
    normalized === "daily"
  );
};

const toDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const toReadableDate = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const getSortedSelectedIds = (selectionMap: Record<string, boolean>) =>
  Object.keys(selectionMap)
    .filter((id) => selectionMap[id])
    .sort();

const isSameSelection = (
  a: Record<string, boolean>,
  b: Record<string, boolean>,
) => {
  const aIds = getSortedSelectedIds(a);
  const bIds = getSortedSelectedIds(b);
  if (aIds.length !== bIds.length) return false;
  for (let index = 0; index < aIds.length; index += 1) {
    if (aIds[index] !== bIds[index]) return false;
  }
  return true;
};

const ClientCompanyBulkAttendancePage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = String(user?.role?.id || "") === "1";

  const [selectedClientCompanyId, setSelectedClientCompanyId] = useState<
    string | null
  >(null);
  const [adminClientCompanies, setAdminClientCompanies] = useState<any[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [attendanceSelectionMap, setAttendanceSelectionMap] = useState<
    Record<string, boolean>
  >({});
  const [nightAttendanceSelectionMap, setNightAttendanceSelectionMap] = useState<
    Record<string, boolean>
  >({});
  const [initialAttendanceSelectionMap, setInitialAttendanceSelectionMap] =
    useState<Record<string, boolean>>({});
  const [initialNightAttendanceSelectionMap, setInitialNightAttendanceSelectionMap] =
    useState<Record<string, boolean>>({});

  const [extraDutySelectionMap, setExtraDutySelectionMap] = useState<
    Record<string, boolean>
  >({});
  const [nightExtraDutySelectionMap, setNightExtraDutySelectionMap] = useState<
    Record<string, boolean>
  >({});
  const [initialExtraDutySelectionMap, setInitialExtraDutySelectionMap] =
    useState<Record<string, boolean>>({});
  const [initialNightExtraDutySelectionMap, setInitialNightExtraDutySelectionMap] =
    useState<Record<string, boolean>>({});
  const [loadingSelections, setLoadingSelections] = useState(false);
  const [saving, setSaving] = useState(false);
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
        }))
        .filter((entry) => isValidId(entry.id))
        .filter((entry) => isDaySelectionType(entry.selectionType))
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
      }))
      .filter((entry) => isValidId(entry.id))
      .filter((entry) => isDaySelectionType(entry.selectionType))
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

  const selectedDateString = useMemo(
    () => toDateString(selectedDate),
    [selectedDate],
  );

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

  const loadExistingSelection = useCallback(
    async (companyId: string, date: string) => {
      setLoadingSelections(true);
      try {
        const response = await api.get("/client-company-attendance/bulk-daily", {
          params: {
            clientCompanyId: companyId,
            date,
          },
        });
        const attendanceIds: string[] = Array.isArray(
          response?.data?.attendanceEmployeeIds,
        )
          ? response.data.attendanceEmployeeIds.map((id: any) => String(id))
          : [];
        const nightAttendanceIds: string[] = Array.isArray(
          response?.data?.nightAttendanceEmployeeIds,
        )
          ? response.data.nightAttendanceEmployeeIds.map((id: any) => String(id))
          : [];
        const extraDutyIds: string[] = Array.isArray(
          response?.data?.extraDutyEmployeeIds,
        )
          ? response.data.extraDutyEmployeeIds.map((id: any) => String(id))
          : [];
        const nightExtraDutyIds: string[] = Array.isArray(
          response?.data?.nightExtraDutyEmployeeIds,
        )
          ? response.data.nightExtraDutyEmployeeIds.map((id: any) => String(id))
          : [];

        const nextAttendanceMap: Record<string, boolean> = {};
        attendanceIds.forEach((id) => {
          nextAttendanceMap[id] = true;
        });
        const nextNightAttendanceMap: Record<string, boolean> = {};
        nightAttendanceIds.forEach((id) => {
          nextNightAttendanceMap[id] = true;
        });
        const nextExtraMap: Record<string, boolean> = {};
        extraDutyIds.forEach((id) => {
          nextExtraMap[id] = true;
        });
        const nextNightExtraMap: Record<string, boolean> = {};
        nightExtraDutyIds.forEach((id) => {
          nextNightExtraMap[id] = true;
        });

        setAttendanceSelectionMap(nextAttendanceMap);
        setInitialAttendanceSelectionMap(nextAttendanceMap);
        setNightAttendanceSelectionMap(nextNightAttendanceMap);
        setInitialNightAttendanceSelectionMap(nextNightAttendanceMap);
        setExtraDutySelectionMap(nextExtraMap);
        setInitialExtraDutySelectionMap(nextExtraMap);
        setNightExtraDutySelectionMap(nextNightExtraMap);
        setInitialNightExtraDutySelectionMap(nextNightExtraMap);
      } catch {
        setAttendanceSelectionMap({});
        setInitialAttendanceSelectionMap({});
        setNightAttendanceSelectionMap({});
        setInitialNightAttendanceSelectionMap({});
        setExtraDutySelectionMap({});
        setInitialExtraDutySelectionMap({});
        setNightExtraDutySelectionMap({});
        setInitialNightExtraDutySelectionMap({});
      } finally {
        setLoadingSelections(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (selectedClientCompanyId) {
      void loadEmployees(selectedClientCompanyId);
      return;
    }
    setEmployees([]);
  }, [selectedClientCompanyId, loadEmployees]);

  useEffect(() => {
    if (!selectedClientCompanyId) {
      setAttendanceSelectionMap({});
      setInitialAttendanceSelectionMap({});
      setNightAttendanceSelectionMap({});
      setInitialNightAttendanceSelectionMap({});
      setExtraDutySelectionMap({});
      setInitialExtraDutySelectionMap({});
      setNightExtraDutySelectionMap({});
      setInitialNightExtraDutySelectionMap({});
      return;
    }
    void loadExistingSelection(selectedClientCompanyId, selectedDateString);
  }, [selectedClientCompanyId, selectedDateString, loadExistingSelection]);

  const toggleAttendance = (employeeId: string) => {
    setAttendanceSelectionMap((prev) => {
      const next = { ...prev };
      if (next[employeeId]) {
        delete next[employeeId];
      } else {
        next[employeeId] = true;
      }
      return next;
    });
  };

  const toggleNightAttendance = (employeeId: string) => {
    setNightAttendanceSelectionMap((prev) => {
      const next = { ...prev };
      if (next[employeeId]) {
        delete next[employeeId];
      } else {
        next[employeeId] = true;
      }
      return next;
    });
  };

  const toggleExtraDuty = (employeeId: string) => {
    setExtraDutySelectionMap((prev) => {
      const next = { ...prev };
      if (next[employeeId]) {
        delete next[employeeId];
      } else {
        next[employeeId] = true;
      }
      return next;
    });
  };

  const toggleNightExtraDuty = (employeeId: string) => {
    setNightExtraDutySelectionMap((prev) => {
      const next = { ...prev };
      if (next[employeeId]) {
        delete next[employeeId];
      } else {
        next[employeeId] = true;
      }
      return next;
    });
  };

  const changeDate = (delta: number) => {
    setSelectedDate((current) => {
      const next = new Date(current);
      next.setDate(current.getDate() + delta);
      return next;
    });
  };

  const attendanceCount = Object.keys(attendanceSelectionMap).length;
  const nightAttendanceCount = Object.keys(nightAttendanceSelectionMap).length;
  const extraDutyCount = Object.keys(extraDutySelectionMap).length;
  const nightExtraDutyCount = Object.keys(nightExtraDutySelectionMap).length;

  const hasSelectionChanges = useMemo(
    () =>
      !isSameSelection(attendanceSelectionMap, initialAttendanceSelectionMap) ||
      !isSameSelection(
        nightAttendanceSelectionMap,
        initialNightAttendanceSelectionMap,
      ) ||
      !isSameSelection(extraDutySelectionMap, initialExtraDutySelectionMap) ||
      !isSameSelection(
        nightExtraDutySelectionMap,
        initialNightExtraDutySelectionMap,
      ),
    [
      attendanceSelectionMap,
      initialAttendanceSelectionMap,
      nightAttendanceSelectionMap,
      initialNightAttendanceSelectionMap,
      extraDutySelectionMap,
      initialExtraDutySelectionMap,
      nightExtraDutySelectionMap,
      initialNightExtraDutySelectionMap,
    ],
  );

  const handleSave = async () => {
    if (!selectedClientCompanyId) return;
    try {
      setError(null);
      setSuccess(null);
      setSaving(true);
      await api.post("/client-company-attendance/bulk-daily", {
        clientCompanyId: selectedClientCompanyId,
        date: selectedDateString,
        attendanceEmployeeIds: Object.keys(attendanceSelectionMap).filter(id => attendanceSelectionMap[id]),
        nightAttendanceEmployeeIds: Object.keys(nightAttendanceSelectionMap).filter(id => nightAttendanceSelectionMap[id]),
        extraDutyEmployeeIds: Object.keys(extraDutySelectionMap).filter(id => extraDutySelectionMap[id]),
        nightExtraDutyEmployeeIds: Object.keys(nightExtraDutySelectionMap).filter(id => nightExtraDutySelectionMap[id]),
      });
      await loadExistingSelection(selectedClientCompanyId, selectedDateString);
      setSuccess("Attendance saved successfully.");
      setTimeout(() => setSuccess(null), 5000);
    } catch (error: any) {
      setError(error?.response?.data?.message || "Failed to save attendance.");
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
              No Day Type Client Company
            </h1>
            <p className="text-gray-600">
              This screen is available only for client company attendance type "days".
            </p>
          </div>
        </div>
      ) : (
        <div className="min-h-screen bg-gray-50">
          <Header currentPage="client-company-bulk-attendance" />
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
                        Bulk Attendance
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
                      onClick={() => changeDate(-1)}
                      className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm transition hover:bg-blue-700"
                    >
                      <ChevronIcon direction="left" />
                    </button>
                    <div className="mx-3 rounded-lg bg-white px-3 py-2 text-center shadow-sm">
                      <div className="text-base font-semibold text-gray-900">
                        {toReadableDate(selectedDate)}
                      </div>
                      <input
                        type="date"
                        value={selectedDateString}
                        onChange={(event) => setSelectedDate(new Date(event.target.value))}
                        className="mt-1 w-full rounded-md border border-gray-300 px-2 py-1 text-center text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => changeDate(1)}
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

                {loadingEmployees || loadingSelections ? (
                  <div className="rounded-lg bg-white p-8 text-center shadow text-gray-500">
                    Loading data...
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
                      <div className="border-b border-gray-200 px-4 py-3.5">
                        <h2 className="text-lg font-semibold text-gray-900">
                          Attendance Employees ({attendanceCount + nightAttendanceCount})
                        </h2>
                      </div>
                      {employees.length === 0 ? (
                        <div className="p-6 text-sm text-gray-500">
                          No employees available for this client company.
                        </div>
                      ) : (
                        <div className="max-h-[62vh] overflow-y-auto">
                          {employees.map((employee) => {
                            const selected = Boolean(attendanceSelectionMap[employee.id]);
                            const nightSelected = Boolean(nightAttendanceSelectionMap[employee.id]);
                            return (
                              <div
                                key={`${employee.employeeType}:${employee.id}`}
                                className="flex w-full items-center justify-between border-b border-gray-100 px-4 py-3"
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
                                      {employee.employeeId ? `ID: ${employee.employeeId}` : "ID: -"}{" "}
                                      | {employee.employeeType}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <div className="flex flex-col items-center">
                                    <span className="text-[10px] text-gray-400 mb-1">Day</span>
                                    <button
                                      type="button"
                                      onClick={() => toggleAttendance(employee.id)}
                                      className={`h-7 w-7 rounded-md border transition flex items-center justify-center ${
                                        selected
                                          ? "border-blue-600 bg-blue-600"
                                          : "border-gray-400 bg-white"
                                      }`}
                                    >
                                      {selected ? (
                                        <svg
                                          viewBox="0 0 24 24"
                                          fill="none"
                                          xmlns="http://www.w3.org/2000/svg"
                                          className="h-full w-full p-[4px] text-white"
                                        >
                                          <path
                                            d="M5 13L9 17L19 7"
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          />
                                        </svg>
                                      ) : null}
                                    </button>
                                  </div>
                                  <div className="flex flex-col items-center">
                                    <span className="text-[10px] text-gray-400 mb-1">Night</span>
                                    <button
                                      type="button"
                                      onClick={() => toggleNightAttendance(employee.id)}
                                      className={`h-7 w-7 rounded-md border transition flex items-center justify-center ${
                                        nightSelected
                                          ? "border-blue-800 bg-blue-800"
                                          : "border-gray-400 bg-white"
                                      }`}
                                    >
                                      {nightSelected ? (
                                        <svg
                                          viewBox="0 0 24 24"
                                          fill="none"
                                          xmlns="http://www.w3.org/2000/svg"
                                          className="h-full w-full p-[4px] text-white"
                                        >
                                          <path
                                            d="M5 13L9 17L19 7"
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          />
                                        </svg>
                                      ) : null}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
                      <div className="border-b border-gray-200 px-4 py-3.5">
                        <h2 className="text-lg font-semibold text-gray-900">
                          Extra Duty Employees ({extraDutyCount + nightExtraDutyCount})
                        </h2>
                      </div>
                      {employees.length === 0 ? (
                        <div className="p-6 text-sm text-gray-500">
                          No employees available for this client company.
                        </div>
                      ) : (
                        <div className="max-h-[62vh] overflow-y-auto">
                          {employees.map((employee) => {
                            const selected = Boolean(extraDutySelectionMap[employee.id]);
                            const nightSelected = Boolean(nightExtraDutySelectionMap[employee.id]);
                            return (
                              <div
                                key={`extra:${employee.employeeType}:${employee.id}`}
                                className="flex w-full items-center justify-between border-b border-gray-100 px-4 py-3"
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
                                      {employee.employeeId ? `ID: ${employee.employeeId}` : "ID: -"}{" "}
                                      | {employee.employeeType}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <div className="flex flex-col items-center">
                                    <span className="text-[10px] text-gray-400 mb-1">Day</span>
                                    <button
                                      type="button"
                                      onClick={() => toggleExtraDuty(employee.id)}
                                      className={`h-7 w-7 rounded-md border transition flex items-center justify-center ${
                                        selected
                                          ? "border-emerald-600 bg-emerald-600"
                                          : "border-gray-400 bg-white"
                                      }`}
                                    >
                                      {selected ? (
                                        <svg
                                          viewBox="0 0 24 24"
                                          fill="none"
                                          xmlns="http://www.w3.org/2000/svg"
                                          className="h-full w-full p-[4px] text-white"
                                        >
                                          <path
                                            d="M5 13L9 17L19 7"
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          />
                                        </svg>
                                      ) : null}
                                    </button>
                                  </div>
                                  <div className="flex flex-col items-center">
                                    <span className="text-[10px] text-gray-400 mb-1">Night</span>
                                    <button
                                      type="button"
                                      onClick={() => toggleNightExtraDuty(employee.id)}
                                      className={`h-7 w-7 rounded-md border transition flex items-center justify-center ${
                                        nightSelected
                                          ? "border-emerald-800 bg-emerald-800"
                                          : "border-gray-400 bg-white"
                                      }`}
                                    >
                                      {nightSelected ? (
                                        <svg
                                          viewBox="0 0 24 24"
                                          fill="none"
                                          xmlns="http://www.w3.org/2000/svg"
                                          className="h-full w-full p-[4px] text-white"
                                        >
                                          <path
                                            d="M5 13L9 17L19 7"
                                            stroke="currentColor"
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          />
                                        </svg>
                                      ) : null}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {hasSelectionChanges ? (
                  <div className="sticky bottom-5 mt-5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => void handleSave()}
                      disabled={saving || loadingEmployees || loadingSelections}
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

export default ClientCompanyBulkAttendancePage;
