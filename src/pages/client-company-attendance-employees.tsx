import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2, X } from "lucide-react";
import Header from "../components/Header";
import { ProtectedRoute } from "../components/AuthGuard";
import { useAuth } from "../context/auth-context";
import { api } from "../config/axios.config";
import { clientCompanyApi } from "../utils/client-company-api";

interface CompanyOption {
  id: string;
  name: string;
}

interface EmployeeItem {
  id: string;
  name: string;
  employeeId?: string;
  post?: string;
  mobileNumber?: string;
  photo?: string;
  employeeType: "biodata" | "gunman";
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

const mapEmployee = (item: any): EmployeeItem => ({
  id: String(item.id),
  name: item.name || "Unknown",
  employeeId: item.employeeId,
  post: item.post,
  mobileNumber: item.mobileNumber,
  photo: item.photo,
  employeeType: item.employeeType === "gunman" ? "gunman" : "biodata",
});

const getEmployeeKey = (employee: EmployeeItem) =>
  `${employee.employeeType}:${employee.id}`;

const ClientCompanyAttendanceEmployeesPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = String(user?.role?.id || "") === "1";

  const [selectedClientCompanyId, setSelectedClientCompanyId] = useState<
    string | null
  >(null);
  const [adminClientCompanies, setAdminClientCompanies] = useState<any[]>([]);
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [listSearchTerm, setListSearchTerm] = useState("");
  const [selectedListKeys, setSelectedListKeys] = useState<string[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<EmployeeItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedEmployeesMap, setSelectedEmployeesMap] = useState<
    Record<string, EmployeeItem>
  >({});
  const [savingSelection, setSavingSelection] = useState(false);
  const [removingEmployeeKey, setRemovingEmployeeKey] = useState<string | null>(
    null,
  );
  const [employeeToRemove, setEmployeeToRemove] = useState<EmployeeItem | null>(
    null,
  );
  const [modalStep, setModalStep] = useState<1 | 2>(1);

  const clientCompanyOptions = useMemo<CompanyOption[]>(() => {
    if (isAdmin) {
      return adminClientCompanies
        .map((company) => ({
          id: toCleanId(company?.id),
          name:
            company?.clientCompanyName ||
            company?.name ||
            company?.companyName,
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
      }))
      .filter((entry) => isValidId(entry.id))
      .map((entry) => ({
        ...entry,
        name: entry.name || `Client Company ${entry.id}`,
      }));
  }, [adminClientCompanies, isAdmin, user?.clientCompanies]);

  const selectedCompanyName = useMemo(
    () =>
      clientCompanyOptions.find(
        (item) => item.id === String(selectedClientCompanyId || ""),
      )?.name || "",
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

  const loadCompanyEmployees = useCallback(async (companyId: string) => {
    setLoadingEmployees(true);
    try {
      const response = await api.get(`/client-company/${companyId}/employees`);
      const data = Array.isArray(response?.data) ? response.data : [];
      setEmployees(data.map(mapEmployee));
    } catch {
      setEmployees([]);
    } finally {
      setLoadingEmployees(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedCompanyId = localStorage.getItem(SELECTED_COMPANY_KEY);
    if (!clientCompanyOptions.length) {
      setSelectedClientCompanyId(null);
      return;
    }
    const validSaved = !!savedCompanyId && clientCompanyOptions.some((item) => item.id === savedCompanyId);
    const fallback = validSaved ? String(savedCompanyId) : clientCompanyOptions[0]!.id;
    setSelectedClientCompanyId(fallback);
    if (savedCompanyId !== fallback) {
      localStorage.setItem(SELECTED_COMPANY_KEY, fallback);
    }
  }, [clientCompanyOptions]);

  useEffect(() => {
    if (!selectedClientCompanyId) {
      setEmployees([]);
      return;
    }
    void loadCompanyEmployees(selectedClientCompanyId);
  }, [selectedClientCompanyId, loadCompanyEmployees]);

  useEffect(() => {
    if (!showModal) return;
    const timeout = setTimeout(async () => {
      if (!searchText.trim()) {
        setSearchResults([]);
        return;
      }
      try {
        setSearching(true);
        const response = await api.get("/client-company/employees/search", {
          params: { search: searchText.trim(), limit: 20 },
        });
        const data = Array.isArray(response?.data)
          ? response.data
          : response?.data?.data || [];
        setSearchResults((data as any[]).map(mapEmployee));
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [searchText, showModal]);

  const filteredEmployees = useMemo(() => {
    const term = listSearchTerm.trim().toLowerCase();
    if (!term) return employees;
    return employees.filter((item) => {
      const name = (item.name || "").toLowerCase();
      const empId = (item.employeeId || "").toLowerCase();
      const post = (item.post || "").toLowerCase();
      return name.includes(term) || empId.includes(term) || post.includes(term);
    });
  }, [employees, listSearchTerm]);

  useEffect(() => {
    setSelectedListKeys([]);
  }, [selectedClientCompanyId, listSearchTerm]);

  const handlePostChange = (employee: EmployeeItem, post: string) => {
    const key = getEmployeeKey(employee);
    setSelectedEmployeesMap((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      return {
        ...prev,
        [key]: { ...existing, post },
      };
    });
  };

  const toggleEmployee = (employee: EmployeeItem) => {
    const key = getEmployeeKey(employee);
    setSelectedEmployeesMap((prev) => {
      const next = { ...prev };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = { ...employee };
      }
      return next;
    });
  };

  const resetModal = () => {
    if (savingSelection) return;
    setShowModal(false);
    setModalStep(1);
    setSearchText("");
    setSearchResults([]);
    setSelectedEmployeesMap({});
  };

  const handleDone = async () => {
    if (!selectedClientCompanyId) return;
    const selectedEmployees = Object.values(selectedEmployeesMap);
    if (!selectedEmployees.length) {
      resetModal();
      return;
    }
    try {
      setSavingSelection(true);
      await api.post(`/client-company/${selectedClientCompanyId}/employees/bulk`, {
        employees: selectedEmployees.map((employee) => ({
          employeeId: employee.id,
          employeeType: employee.employeeType,
          post: employee.post,
        })),
      });
      await loadCompanyEmployees(selectedClientCompanyId);
      resetModal();
    } finally {
      setSavingSelection(false);
    }
  };

  const handleRemove = async (employee: EmployeeItem) => {
    if (!selectedClientCompanyId) return;
    const employeeKey = getEmployeeKey(employee);
    try {
      setRemovingEmployeeKey(employeeKey);
      const response = await api.del(
        `/client-company/${selectedClientCompanyId}/employees`,
        {
          data: {
            employeeId: employee.id,
            employeeType: employee.employeeType,
          },
        },
      );
      const data = Array.isArray(response?.data) ? response.data : [];
      setEmployees(data.map(mapEmployee));
    } finally {
      setRemovingEmployeeKey(null);
    }
  };

  const openRemoveConfirmation = (employee: EmployeeItem) => {
    if (removingEmployeeKey) return;
    setEmployeeToRemove(employee);
  };

  const closeRemoveConfirmation = () => {
    if (removingEmployeeKey) return;
    setEmployeeToRemove(null);
  };

  const confirmRemoveEmployee = async () => {
    if (!employeeToRemove) return;
    await handleRemove(employeeToRemove);
    setEmployeeToRemove(null);
  };

  const selectedCount = Object.keys(selectedEmployeesMap).length;

  const handleCompanyChange = (companyId: string) => {
    const nextCompanyId = String(companyId || "");
    if (!nextCompanyId) return;
    setSelectedClientCompanyId(nextCompanyId);
    if (typeof window !== "undefined") {
      localStorage.setItem(SELECTED_COMPANY_KEY, nextCompanyId);
    }
  };

  const handleToggleListSelect = (key: string) => {
    setSelectedListKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleSelectAllList = () => {
    if (
      selectedListKeys.length === filteredEmployees.length &&
      filteredEmployees.length > 0
    ) {
      setSelectedListKeys([]);
    } else {
      setSelectedListKeys(filteredEmployees.map(getEmployeeKey));
    }
  };

  const handleBulkDelete = () => {
    if (selectedListKeys.length === 0) return;
    setShowBulkDeleteModal(true);
  };

  const handleConfirmBulkDelete = async () => {
    if (!selectedClientCompanyId) return;
    setIsBulkDeleting(true);
    try {
      for (const key of selectedListKeys) {
        const employee = employees.find((e) => getEmployeeKey(e) === key);
        if (employee) {
          await api.del(
            `/client-company/${selectedClientCompanyId}/employees`,
            {
              data: {
                employeeId: employee.id,
                employeeType: employee.employeeType,
              },
            },
          );
        }
      }
      setSelectedListKeys([]);
      void loadCompanyEmployees(selectedClientCompanyId);
    } catch (error) {
      console.error("Bulk delete failed", error);
      alert("Some employees could not be removed.");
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
        <Header currentPage="client-company-attendance-employees" />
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
                    <h1 className="text-2xl font-bold text-gray-900">Attendance Employees</h1>
                    <p className="mt-1 text-sm text-gray-600">{selectedCompanyName || "-"}</p>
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
                      onClick={() => {
                        setShowModal(true);
                        setModalStep(1);
                      }}
                      className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                      <Plus className="h-4 w-4" />
                      Add Employee
                    </button>
                  </div>
                </div>
                <div className="relative mt-4">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    value={listSearchTerm}
                    onChange={(event) => setListSearchTerm(event.target.value)}
                    placeholder="Search employees..."
                    className="w-full rounded-md border border-gray-300 bg-white py-2 pl-9 pr-3"
                  />
                </div>

                {filteredEmployees.length > 0 && (
                  <div className="mt-4 flex items-center justify-between border-t pt-4">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={
                          selectedListKeys.length === filteredEmployees.length &&
                          filteredEmployees.length > 0
                        }
                        onChange={handleSelectAllList}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm font-medium text-gray-700">
                        Select All ({filteredEmployees.length})
                      </span>
                    </div>
                    {selectedListKeys.length > 0 && (
                      <button
                        type="button"
                        onClick={handleBulkDelete}
                        disabled={isBulkDeleting}
                        className="inline-flex items-center gap-2 rounded-md bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-60"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete Selected ({selectedListKeys.length})
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-lg bg-white shadow">
                {loadingEmployees ? (
                  <div className="p-8 text-center text-gray-500">Loading employees...</div>
                ) : filteredEmployees.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    {listSearchTerm ? "No employees found for this search." : "No employees added for this client company."}
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {filteredEmployees.map((employee) => {
                      const key = getEmployeeKey(employee);
                      return (
                        <div
                          key={key}
                          className="flex items-center justify-between gap-3 p-4"
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={selectedListKeys.includes(key)}
                              onChange={() => handleToggleListSelect(key)}
                              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            {employee.photo ? (
                              <img
                                src={employee.photo}
                                alt={employee.name}
                                className="h-12 w-12 rounded-full border border-gray-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-200 font-semibold text-gray-700">
                                {(employee.name || "?").charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="font-medium text-gray-900">{employee.name}</div>
                              <div className="text-sm text-gray-500">
                                {employee.employeeId ? `ID: ${employee.employeeId}` : "ID: -"} •{" "}
                                {employee.employeeType}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => openRemoveConfirmation(employee)}
                            disabled={removingEmployeeKey === key}
                            className="rounded-full bg-red-100 p-2 text-red-600 hover:bg-red-200 disabled:opacity-60"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </main>

        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-lg bg-white shadow-xl">
              <div className="border-b border-gray-200 p-4">
                {modalStep === 1 ? (
                  <>
                    <div className="border-b border-gray-200 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-lg font-semibold text-gray-900">Search Biodata / Gunman</h2>
                        <button type="button" onClick={resetModal} disabled={savingSelection} className="text-gray-500 hover:text-gray-700">
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                      <div className="relative mt-3">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                          value={searchText}
                          onChange={(event) => setSearchText(event.target.value)}
                          placeholder="Search by name, employee id, mobile..."
                          className="w-full rounded-md border border-gray-300 py-2 pl-9 pr-3"
                          disabled={savingSelection}
                        />
                      </div>
                    </div>
                    <div className="max-h-[50vh] overflow-auto">
                      {searching ? (
                        <div className="p-4 text-center text-sm text-gray-500">Searching...</div>
                      ) : searchResults.length === 0 ? (
                        <div className="p-4 text-center text-sm text-gray-500">
                          {searchText.trim() ? "No biodata/gunman found." : "Type to search biodata/gunman."}
                        </div>
                      ) : (
                        searchResults.map((employee) => {
                          const selected = Boolean(selectedEmployeesMap[getEmployeeKey(employee)]);
                          return (
                            <button
                              key={getEmployeeKey(employee)}
                              type="button"
                              onClick={() => toggleEmployee(employee)}
                              disabled={savingSelection}
                              className={`flex w-full items-center justify-between border-b border-gray-100 px-4 py-3 text-left hover:bg-gray-50 ${
                                selected ? "bg-blue-50" : ""
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                {employee.photo ? (
                                  <img
                                    src={employee.photo}
                                    alt={employee.name}
                                    className="h-10 w-10 rounded-full border border-gray-200 object-cover"
                                  />
                                ) : (
                                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 font-semibold text-gray-700 text-sm">
                                    {(employee.name || "?").charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <div>
                                  <div className="font-medium text-gray-900">{employee.name}</div>
                                  <div className="text-sm text-gray-500">
                                    {employee.employeeId ? `ID: ${employee.employeeId}` : "ID: -"} •{" "}
                                    {employee.post || "Post: -"} • {employee.employeeType}
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`inline-flex h-5 w-5 items-center justify-center rounded border ${
                                  selected
                                    ? "border-blue-600 bg-blue-600 text-white"
                                    : "border-gray-300 text-transparent"
                                }`}
                              >
                                <span className="text-xs font-bold">✓</span>
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row items-center gap-2 border-t border-gray-200 p-4">
                      <button
                        type="button"
                        onClick={resetModal}
                        disabled={savingSelection}
                        className="w-full rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700"
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalStep(2)}
                        disabled={savingSelection || selectedCount === 0}
                        className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                      >
                        Next ({selectedCount})
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="border-b border-gray-200 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-lg font-semibold text-gray-900">Edit Post for Selected Employees</h2>
                        <button type="button" onClick={resetModal} disabled={savingSelection} className="text-gray-500 hover:text-gray-700">
                          <X className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                    <div className="max-h-[60vh] overflow-auto bg-gray-50 p-4">
                      <div className="space-y-3">
                        {Object.values(selectedEmployeesMap).map((employee) => (
                          <div key={getEmployeeKey(employee)} className="flex flex-col gap-2 rounded-md border border-gray-200 bg-white p-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                {employee.photo ? (
                                  <img
                                    src={employee.photo}
                                    alt={employee.name}
                                    className="h-10 w-10 rounded-full border border-gray-200 object-cover"
                                  />
                                ) : (
                                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 font-semibold text-gray-700 text-sm">
                                    {(employee.name || "?").charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <div className="font-medium text-gray-900">{employee.name}</div>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleEmployee(employee)}
                                className="text-red-500 hover:text-red-700"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-gray-500">Post:</span>
                              <input
                                type="text"
                                value={employee.post || ""}
                                onChange={(e) => handlePostChange(employee, e.target.value)}
                                placeholder="Enter post..."
                                className="flex-1 rounded-md border border-gray-300 px-2 py-1 text-sm"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row items-center gap-2 border-t border-gray-200 p-4">
                      <button
                        type="button"
                        onClick={() => setModalStep(1)}
                        disabled={savingSelection}
                        className="w-full rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDone()}
                        disabled={savingSelection || selectedCount === 0}
                        className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                      >
                        {savingSelection ? "Saving..." : `Save (${selectedCount})`}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {employeeToRemove && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl">
              <h2 className="text-lg font-semibold text-gray-900">Confirm Delete</h2>
              <p className="mt-2 text-sm text-gray-600">
                Are you sure you want to remove{" "}
                <span className="font-medium text-gray-900">
                  {employeeToRemove.name || "this employee"}
                </span>{" "}
                from this client company?
              </p>
              <div className="mt-5 flex flex-col sm:flex-row items-center gap-2">
                <button
                  type="button"
                  onClick={closeRemoveConfirmation}
                  disabled={Boolean(removingEmployeeKey)}
                  className="w-full rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirmRemoveEmployee()}
                  disabled={Boolean(removingEmployeeKey)}
                  className="w-full rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {removingEmployeeKey ? "Removing..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}

        {showBulkDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl">
              <h3 className="text-lg font-semibold text-gray-900">
                Bulk Delete Employees
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Are you sure you want to remove {selectedListKeys.length} selected employees from this client company?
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

export default ClientCompanyAttendanceEmployeesPage;
