import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Edit2, Plus, Search, Trash2, User, X } from "lucide-react";
import { useRouter } from "next/router";
import Header from "../components/Header";
import { ProtectedRoute } from "../components/AuthGuard";
import { useAuth } from "../context/auth-context";
import { clientCompanyAttendanceApi } from "../utils/client-company-attendance-api";
import type { ClientCompanyAttendance } from "../types/client-company-attendance";
import { clientCompanyApi } from "../utils/client-company-api";
import { AUTH_TOKEN_KEY } from "../config/axios.config";

interface CompanyOption {
  id: string;
  name: string;
  selectionType: string;
}

const SELECTED_COMPANY_KEY = "SPACE_ID_KEY";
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

const toCleanId = (value: unknown) => String(value ?? "").trim();

const isValidId = (id: string) => {
  if (!id) return false;
  if (id === "undefined" || id === "null" || id === "{}") return false;
  if (id === "[object Object]") return false;
  if (/^\{.*\}$/.test(id)) return false;
  return true;
};

const ClientCompanyAttendanceListPage: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = String(user?.role?.id || "") === "1";

  const [selectedClientCompanyId, setSelectedClientCompanyId] = useState<
    string | null
  >(null);
  const [adminClientCompanies, setAdminClientCompanies] = useState<any[]>([]);
  const [attendanceList, setAttendanceList] = useState<ClientCompanyAttendance[]>(
    [],
  );
  const [loadingAttendance, setLoadingAttendance] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const initialDate = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() - 1, 1);
  }, []);
  const [selectedMonth, setSelectedMonth] = useState<string>(
    MONTHS[initialDate.getMonth()] ?? "January",
  );
  const [selectedYear, setSelectedYear] = useState<number>(
    new Date().getFullYear(),
  );
  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 21 }, (_, index) => currentYear - 10 + index);
  }, []);
  const [deleteTarget, setDeleteTarget] =
    useState<ClientCompanyAttendance | null>(null);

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

  const loadAttendance = useCallback(async (companyId: string, month: string, year: number) => {
    setLoadingAttendance(true);
    try {
      const limit = 100;
      let page = 1;
      let hasMore = true;
      let allData: ClientCompanyAttendance[] = [];

      while (hasMore) {
        const response = await clientCompanyAttendanceApi.getAll({
          page,
          limit,
          clientCompanyId: companyId,
          month: month === "All" ? undefined : month,
          year,
          sortBy: "createdAt",
          sortOrder: "desc",
        });
        const pageData = Array.isArray(response?.data) ? response.data : [];
        allData = allData.concat(pageData);
        if (response.total > 0) {
          hasMore = allData.length < response.total;
        } else {
          hasMore = pageData.length === limit;
        }
        page += 1;
      }

      setAttendanceList(allData);
    } catch {
      setAttendanceList([]);
    } finally {
      setLoadingAttendance(false);
    }
  }, []);

  useEffect(() => {
    setSearchTerm("");
    setSelectedIds([]);
    if (!selectedClientCompanyId) {
      setAttendanceList([]);
      return;
    }
    void loadAttendance(selectedClientCompanyId, selectedMonth, selectedYear);
  }, [selectedClientCompanyId, selectedMonth, selectedYear, loadAttendance]);

  const filteredAttendance = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return attendanceList;
    return attendanceList.filter((item) => {
      const name = (item.biodata?.name || item.biodataId || "").toLowerCase();
      const empId = (item.biodata?.employeeId || "").toLowerCase();
      const month = (item.month || "").toLowerCase();
      const year = String(item.year || "");
      return (
        name.includes(term) ||
        empId.includes(term) ||
        month.includes(term) ||
        year.includes(term)
      );
    });
  }, [attendanceList, searchTerm]);

  const handleDownloadPdf = async () => {
    if (!selectedClientCompanyId) {
      alert("Please select client company.");
      return;
    }
    try {
      setDownloadingPdf(true);
      const token = localStorage.getItem(AUTH_TOKEN_KEY);
      if (!token) {
        alert("Please login again.");
        return;
      }
      const response = await fetch("/api/attendance-muster-mobile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          Language: localStorage.getItem("language") || "en",
        },
        body: JSON.stringify({
          selectedClientCompanyId,
          selectedMonth,
          selectedYear,
        }),
      });
      if (!response.ok) {
        const errorText = await response.text();
        alert(errorText || "Failed to generate attendance muster PDF.");
        return;
      }
      const payload = (await response.json()) as { fileName?: string; base64?: string };
      if (!payload.base64) {
        alert("Invalid PDF response.");
        return;
      }
      const fileName =
        payload.fileName ||
        `attendance-muster-${selectedMonth}-${selectedYear}-${Date.now()}.pdf`;
      const binary = window.atob(payload.base64);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      alert("Failed to download attendance muster PDF.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeletingId(deleteTarget.id);
      await clientCompanyAttendanceApi.delete(deleteTarget.id);
      if (selectedClientCompanyId) {
        await loadAttendance(selectedClientCompanyId, selectedMonth, selectedYear);
      }
    } finally {
      setDeletingId(null);
      setDeleteTarget(null);
    }
  };

  const handleCompanyChange = (companyId: string) => {
    const nextCompanyId = String(companyId || "");
    if (!nextCompanyId) return;
    setSelectedClientCompanyId(nextCompanyId);
    if (typeof window !== "undefined") {
      localStorage.setItem(SELECTED_COMPANY_KEY, nextCompanyId);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredAttendance.length && filteredAttendance.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredAttendance.map((item) => item.id));
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setShowBulkDeleteModal(true);
  };

  const handleConfirmBulkDelete = async () => {
    setIsBulkDeleting(true);
    try {
      for (const id of selectedIds) {
        await clientCompanyAttendanceApi.delete(id);
      }
      setSelectedIds([]);
      if (selectedClientCompanyId) {
        void loadAttendance(selectedClientCompanyId, selectedMonth, selectedYear);
      }
    } catch (error) {
      console.error("Bulk delete failed", error);
      alert("Some records could not be deleted.");
    } finally {
      setIsBulkDeleting(false);
      setShowBulkDeleteModal(false);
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
            {!hasClientCompanies ? (
              <div className="rounded-lg bg-white p-8 text-center shadow">
                <h1 className="text-xl font-semibold text-gray-900">No Client Company Assigned</h1>
                <p className="mt-2 text-gray-600">
                  You have no client company. Please contact admin and allot client company.
                </p>
              </div>
            ) : !hasValidSelectedCompany ? (
              <div className="rounded-lg bg-white p-8 text-center shadow">
                <h1 className="text-xl font-semibold text-gray-900">Select Client Company</h1>
                <p className="mt-2 text-gray-600">
                  Please select a client company from profile to continue.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-4 rounded-lg bg-white p-5 shadow">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">Client Company Attendance</h1>
                      <p className="mt-1 text-sm text-gray-600">
                        {selectedClientCompany?.name || "-"}
                      </p>
                    </div>
                    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                      <select
                        value={String(selectedClientCompanyId || "")}
                        onChange={(event) => handleCompanyChange(event.target.value)}
                        className="w-full sm:w-auto min-w-[220px] rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
                      >
                        {clientCompanyOptions.map((company) => (
                          <option key={company.id} value={company.id}>
                            {company.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => router.push("/client-company-generate-attendance")}
                        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                      >
                        <Plus className="h-4 w-4" />
                        Add Attendance
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
                    <select
                      value={selectedMonth}
                      onChange={(event) => setSelectedMonth(event.target.value)}
                      className="w-full sm:w-auto rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900"
                    >
                      <option value="All">All Months</option>
                      {MONTHS.map((month) => (
                        <option key={month} value={month}>
                          {month}
                        </option>
                      ))}
                    </select>
                    <select
                      value={String(selectedYear)}
                      onChange={(event) => setSelectedYear(Number(event.target.value))}
                      className="w-full sm:w-auto rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-900"
                    >
                      {yearOptions.map((year) => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleDownloadPdf()}
                      disabled={downloadingPdf || loadingAttendance || !hasValidSelectedCompany}
                      className="inline-flex w-full sm:w-auto justify-center items-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <Download className="h-4 w-4" />
                      {downloadingPdf ? "Generating PDF..." : "Download PDF"}
                    </button>
                  </div>

                  <div className="relative mt-4">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder="Search attendance..."
                      className="w-full rounded-md border border-gray-300 bg-white py-2 pl-9 pr-9"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {filteredAttendance.length > 0 && (
                    <div className="mt-4 flex items-center justify-between border-t pt-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={
                            selectedIds.length === filteredAttendance.length &&
                            filteredAttendance.length > 0
                          }
                          onChange={handleSelectAll}
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm font-medium text-gray-700">
                          Select All ({filteredAttendance.length})
                        </span>
                      </div>
                      {selectedIds.length > 0 && (
                        <button
                          type="button"
                          onClick={handleBulkDelete}
                          disabled={isBulkDeleting}
                          className="inline-flex items-center gap-2 rounded-md bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-60"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete Selected ({selectedIds.length})
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="rounded-lg bg-white shadow">
                  {loadingAttendance ? (
                    <div className="p-8 text-center text-gray-500">Loading attendance...</div>
                  ) : filteredAttendance.length === 0 ? (
                    <div className="p-10 text-center">
                      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                        <User className="h-7 w-7" />
                      </div>
                      <h2 className="text-lg font-semibold text-gray-900">
                        {searchTerm ? "No Attendance Found" : "No Attendance Records Yet"}
                      </h2>
                      <p className="mt-2 text-sm text-gray-600">
                        {searchTerm
                          ? "Try another search term for this client company."
                          : "Generate attendance for selected employees to see records here."}
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {filteredAttendance.map((item) => {
                        const scopedGroup = (item.groups || []).find(
                          (entry) =>
                            String(entry.clientCompanyId) ===
                            String(selectedClientCompanyId),
                        );
                        const name = item.biodata?.name || item.biodataId;
                        const empId = item.biodata?.employeeId || "-";
                        return (
                          <div key={item.id} className="flex items-start gap-3 p-4">
                            <div className="pt-1">
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(item.id)}
                                onChange={() => handleToggleSelect(item.id)}
                                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              />
                            </div>
                            <div className="flex-1">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                  <div className="font-semibold text-gray-900">{name}</div>
                                  <div className="text-sm text-gray-500">
                                    {item.month} {item.year}
                                  </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-700">
                                    ID: {empId}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      router.push({
                                        pathname: "/client-company-generate-attendance",
                                        query: { attendanceId: item.id, mode: "edit" },
                                      })
                                    }
                                    className="rounded-full bg-emerald-100 p-2 text-emerald-600 hover:bg-emerald-200"
                                  >
                                    <Edit2 className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(item)}
                                    disabled={deletingId === item.id}
                                    className="rounded-full bg-red-100 p-2 text-red-600 hover:bg-red-200 disabled:opacity-60"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                                <div className="flex justify-between border-b border-gray-50 pb-1">
                                  <span className="text-gray-500">Day Days: </span>
                                  <span className="font-medium text-gray-900">
                                    {scopedGroup?.daysPresent?.length || scopedGroup?.days || 0}
                                  </span>
                                </div>
                                <div className="flex justify-between border-b border-gray-50 pb-1">
                                  <span className="text-gray-500">Night Days: </span>
                                  <span className="font-medium text-gray-900">
                                    {scopedGroup?.nightDaysPresent?.length || scopedGroup?.nightDays || 0}
                                  </span>
                                </div>
                                <div className="flex justify-between border-b border-gray-50 pb-1">
                                  <span className="text-gray-500">Day Extra: </span>
                                  <span className="font-medium text-gray-900">
                                    {scopedGroup?.extraDutiesDays?.length || scopedGroup?.extraDuties || 0}
                                  </span>
                                </div>
                                <div className="flex justify-between border-b border-gray-50 pb-1">
                                  <span className="text-gray-500">Night Extra: </span>
                                  <span className="font-medium text-gray-900">
                                    {scopedGroup?.nightExtraDutiesDays?.length || scopedGroup?.nightExtraDuties || 0}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </main>
          {deleteTarget && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl">
                <h3 className="text-lg font-semibold text-gray-900">
                  Delete Attendance
                </h3>
                <p className="mt-2 text-sm text-gray-600">
                  Are you sure you want to delete this attendance record?
                </p>
                <div className="mt-4 flex flex-col sm:flex-row items-center sm:justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    disabled={deletingId === deleteTarget.id}
                    className="w-full sm:w-auto rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete()}
                    disabled={deletingId === deleteTarget.id}
                    className="w-full sm:w-auto rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {deletingId === deleteTarget.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {showBulkDeleteModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl">
                <h3 className="text-lg font-semibold text-gray-900">
                  Bulk Delete Attendance
                </h3>
                <p className="mt-2 text-sm text-gray-600">
                  Are you sure you want to delete {selectedIds.length} selected attendance records?
                </p>
                <div className="mt-4 flex flex-col sm:flex-row items-center sm:justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkDeleteModal(false)}
                    disabled={isBulkDeleting}
                    className="w-full sm:w-auto rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleConfirmBulkDelete()}
                    disabled={isBulkDeleting}
                    className="w-full sm:w-auto rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {isBulkDeleting ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </ProtectedRoute>
  );
};

export default ClientCompanyAttendanceListPage;
