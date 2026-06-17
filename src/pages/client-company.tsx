import React, { useEffect, useState } from "react";
import { ProtectedRoute } from "../components/AuthGuard";
import Header from "../components/Header";
import { useAuth } from "../context/auth-context";
import { clientCompanyApi } from "../utils/client-company-api";
import type {
  ClientCompany,
  CreateClientCompanyDto,
  QueryClientCompanyDto,
} from "../types/client-company";
import { Plus, X } from "lucide-react";

const ClientCompanyPage: React.FC = () => {
  const { user } = useAuth();
  const [clientCompanyList, setClientCompanyList] = useState<ClientCompany[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedClientCompany, setSelectedClientCompany] =
    useState<ClientCompany | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<CreateClientCompanyDto>({
    clientCompanyName: "",
    pTax: false,
    medical: false,
    designations: [{ designation: "", basicPay: "" }],
    enableCustomDateRange: false,
    previousMonthDay: undefined,
    currentMonthDay: undefined,
  });

  const limit = 10;
  const isAdmin = user?.role?.id === "1";
  const isAssistant = user?.companyRole === "assistant";
  const isAuthenticated = user !== null;

  const fetchClientCompanies = async (
    page: number = 1,
    search: string = ""
  ) => {
    try {
      setLoading(true);
      setError(null);

      const query: QueryClientCompanyDto = {
        page,
        limit,
        search: search || undefined,
        sortBy: "createdAt",
        sortOrder: "desc",
      };

      const response = await clientCompanyApi.getAll(query);
      setClientCompanyList(response.data);
      setTotalRecords(response.total);
      setCurrentPage(page);
    } catch (err) {
      setError("Failed to fetch client companies");
      console.error("Error fetching client companies:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClientCompanies();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchClientCompanies(1, searchTerm);
  };

  const handlePageChange = (page: number) => {
    fetchClientCompanies(page, searchTerm);
  };

  const handleAdd = () => {
    setSelectedClientCompany(null);
    setFormData({
      clientCompanyName: "",
      pTax: false,
      medical: false,
      designations: [{ designation: "", basicPay: "" }],
      enableCustomDateRange: false,
      previousMonthDay: undefined,
      currentMonthDay: undefined,
    });
    setShowModal(true);
  };

  const handleEdit = (clientCompany: ClientCompany) => {
    setSelectedClientCompany(clientCompany);
    setFormData({
      clientCompanyName: clientCompany.clientCompanyName,
      pTax: clientCompany.pTax,
      medical: clientCompany.medical,
      designations: clientCompany.designations.length > 0 
        ? clientCompany.designations 
        : [{ designation: "", basicPay: "" }],
      enableCustomDateRange: clientCompany.enableCustomDateRange || false,
      previousMonthDay: clientCompany.previousMonthDay,
      currentMonthDay: clientCompany.currentMonthDay,
    });
    setShowModal(true);
  };

  const handleDelete = (clientCompany: ClientCompany) => {
    setSelectedClientCompany(clientCompany);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!selectedClientCompany) return;

    try {
      setDeletingId(selectedClientCompany.id.toString());
      await clientCompanyApi.delete(selectedClientCompany.id.toString());
      await fetchClientCompanies(currentPage, searchTerm);
      setShowDeleteConfirm(false);
      setSelectedClientCompany(null);
    } catch (err) {
      setError("Failed to delete client company");
      console.error("Error deleting client company:", err);
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (selectedClientCompany) {
        // Update
        await clientCompanyApi.update(
          selectedClientCompany.id.toString(),
          formData
        );
      } else {
        // Create
        await clientCompanyApi.create(formData);
      }
      await fetchClientCompanies(currentPage, searchTerm);
      setShowModal(false);
      setSelectedClientCompany(null);
      setFormData({
        clientCompanyName: "",
        pTax: false,
        medical: false,
        designations: [{ designation: "", basicPay: "" }],
        enableCustomDateRange: false,
        previousMonthDay: undefined,
        currentMonthDay: undefined,
      });
    } catch (err) {
      setError(
        selectedClientCompany
          ? "Failed to update client company"
          : "Failed to create client company"
      );
      console.error("Error saving client company:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isAuthenticated && !isAdmin && !isAssistant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-md">
          <div className="mb-4 text-6xl text-red-500">🚫</div>
          <h1 className="mb-2 text-2xl font-bold text-gray-900">
            Access Denied
          </h1>
          <p className="text-gray-600">
            You don't have permission to access this page. Only administrators
            can manage client companies.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <Header currentPage="client-company" />
        <main className="mx-auto max-w-7xl px-0 py-6 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
              <h1 className="text-2xl font-bold text-gray-900">
                Client Company Management
              </h1>
              <p className="text-gray-600">
                Welcome to your dashboard. Manage security personnel biodata and
                generate reports.
              </p>
            </div>

            {/* Records Table */}
            <div className="mt-8 rounded-lg bg-white shadow">
              <div className="border-b border-gray-200 px-4 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="hidden text-lg font-medium text-gray-900 md:block">
                    Client Company Management
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleAdd}
                      className="flex items-center rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add New
                    </button>
                  </div>
                </div>
              </div>

              {/* Search Bar */}
              <div className="border-b border-gray-200 px-4 py-4">
                <form onSubmit={handleSearch} className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search by name, employee ID, Aadhar number, or mobile number..."
                      className="w-full rounded-md border border-gray-300 py-2 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400">
                      <svg
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                      </svg>
                    </div>
                    {searchTerm && (
                      <X className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer bg-gray-200 rounded-full p-1" onClick={() => setSearchTerm("")} />
                    )}
                  </div>
                  <button
                    type="submit"
                    className="rounded-md bg-gray-600 px-6 py-2 text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                  >
                    Search
                  </button>
                </form>
              </div>

        {/* <main className="mx-auto max-w-7xl px-0 py-6 sm:px-6 lg:px-8">
          <div className="px-0 py-6 sm:px-4">
            <div className="mb-8 flex items-center justify-between px-3">
              <div>
                <h1 className="text-xl font-bold text-gray-900 sm:text-3xl">
                  Client Company Management
                </h1>
                <p className="mt-2 hidden text-gray-600 sm:inline">
                  Manage client companies and their details.
                </p>
              </div>
              <button
                onClick={handleAdd}
                className="rounded-md bg-blue-600 px-0 sm:px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                + Add Client Company
              </button>
            </div>

            <div className="mb-6 px-3">
              <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative sm:flex-1">
                  <input
                    type="text"
                    placeholder="Search by company name, designation, or basic pay..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="rounded-md border border-gray-300 sm:flex-1 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 w-full"
                  />
                  {searchTerm && (
                    <X className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer bg-gray-200 rounded-full p-1" onClick={() => setSearchTerm("")} />
                  )}
                </div>
                <button
                  type="submit"
                  className="rounded-md bg-indigo-600 px-6 py-2 text-white hover:bg-indigo-700"
                >
                  Search
                </button>
              </form>
            </div> */}

            {/* Error Message */}
            {error && (
              <div className="mb-4 rounded-md bg-red-50 p-4">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-red-700">{error}</div>
                  <button
                    onClick={() => setError(null)}
                    className="text-red-500 hover:text-red-700"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}

            {/* Client Companies Table */}
            <div className="mt-8 rounded-lg bg-white shadow">
              <div className="overflow-x-auto">
                {loading ? (
                  <div className="p-8 text-center text-gray-500">
                    Loading client companies...
                  </div>
                ) : clientCompanyList.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    No client companies found
                  </div>
                ) : (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Company Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Designations
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          P Tax
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Medical
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Created At
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white">
                      {clientCompanyList.map((item) => (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                            {item.clientCompanyName}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">
                            <div className="space-y-1">
                              {item.designations && item.designations.length > 0 ? (
                                item.designations.map((des, idx) => (
                                  <div key={idx} className="text-sm">
                                    <span className="font-medium">{des.designation}</span>
                                    {" - "}
                                    <span className="text-gray-600">₹{des.basicPay}</span>
                                  </div>
                                ))
                              ) : (
                                <span className="text-gray-400">No designations</span>
                              )}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                            <span
                              className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                item.pTax
                                  ? "bg-green-100 text-green-800"
                                  : "bg-gray-100 text-gray-800"
                              }`}
                            >
                              {item.pTax ? "Yes" : "No"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                            <span
                              className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                item.medical
                                  ? "bg-green-100 text-green-800"
                                  : "bg-gray-100 text-gray-800"
                              }`}
                            >
                              {item.medical ? "Yes" : "No"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                            {item.createdAt
                              ? new Date(item.createdAt).toLocaleDateString()
                              : "N/A"}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm font-medium">
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleEdit(item)}
                                className="rounded-md bg-blue-600 px-3 py-1 text-white hover:bg-blue-700"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDelete(item)}
                                disabled={deletingId === item.id.toString()}
                                className="rounded-md bg-red-600 px-3 py-1 text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {deletingId === item.id.toString()
                                  ? "Deleting..."
                                  : "Delete"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Pagination */}
              {(currentPage > 1 || clientCompanyList.length === limit) && (
                <div className="border-t border-gray-200 bg-white px-4 py-3 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-1 justify-between sm:hidden">
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={clientCompanyList.length < limit}
                        className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                    <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm text-gray-700">
                          Page{" "}
                          <span className="font-medium">{currentPage}</span>
                          {clientCompanyList.length > 0 && (
                            <>
                              {" "}
                              (Showing{" "}
                              <span className="font-medium">
                                {(currentPage - 1) * limit + 1}
                              </span>{" "}
                              to{" "}
                              <span className="font-medium">
                                {(currentPage - 1) * limit +
                                  clientCompanyList.length}
                              </span>{" "}
                              of {totalRecords})
                            </>
                          )}
                        </p>
                      </div>
                      <div>
                        <nav
                          className="isolate inline-flex -space-x-px rounded-md shadow-sm"
                          aria-label="Pagination"
                        >
                          <button
                            onClick={() => handlePageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                            className="relative inline-flex items-center rounded-l-md border border-gray-300 bg-white px-2 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Previous
                          </button>
                          <span className="relative inline-flex items-center border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700">
                            Page {currentPage}
                          </span>
                          <button
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={clientCompanyList.length < limit}
                            className="relative inline-flex items-center rounded-r-md border border-gray-300 bg-white px-2 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Next
                          </button>
                        </nav>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex min-h-screen items-center justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
              <div
                className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
                onClick={() => setShowModal(false)}
              ></div>
              <div className="inline-block transform overflow-hidden rounded-lg bg-white text-left align-bottom shadow-xl transition-all w-full sm:my-8 sm:w-full sm:max-w-lg sm:align-middle">
                <div className="bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-medium text-gray-900">
                      {selectedClientCompany
                        ? "Edit Client Company"
                        : "Add Client Company"}
                    </h3>
                    <button
                      onClick={() => setShowModal(false)}
                      className="text-gray-400 hover:text-gray-600"
                      disabled={isSubmitting}
                    >
                      <span className="text-2xl">×</span>
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label
                        htmlFor="clientCompanyName"
                        className="mb-1 block text-sm font-medium text-gray-700"
                      >
                        Client Company Name *
                      </label>
                      <input
                        type="text"
                        id="clientCompanyName"
                        required
                        value={formData.clientCompanyName}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            clientCompanyName: e.target.value,
                          })
                        }
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        placeholder="Enter company name"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="pTax"
                        className="mb-1 block text-sm font-medium text-gray-700"
                      >
                        P Tax
                      </label>
                      <div className="flex items-center justify-between rounded-md border border-gray-300 px-3 py-2">
                        <label
                          htmlFor="pTax"
                          className="text-sm font-medium text-gray-700/50"
                        >
                          P Tax
                        </label>
                        <div className="flex items-center gap-3">
                          <span
                            className={`text-sm font-medium ${
                              formData.pTax ? "text-gray-500" : "text-gray-900"
                            }`}
                          >
                            No
                          </span>
                          <button
                            type="button"
                            id="pTax"
                            onClick={() =>
                              setFormData({ ...formData, pTax: !formData.pTax })
                            }
                            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
                              formData.pTax ? "bg-indigo-600" : "bg-gray-200"
                            }`}
                            role="switch"
                            aria-checked={formData.pTax}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                formData.pTax
                                  ? "translate-x-5"
                                  : "translate-x-0"
                              }`}
                            />
                          </button>
                          <span
                            className={`text-sm font-medium ${
                              formData.pTax ? "text-gray-900" : "text-gray-500"
                            }`}
                          >
                            Yes
                          </span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="medical"
                        className="mb-1 block text-sm font-medium text-gray-700"
                      >
                        Medical
                      </label>

                      <div className="flex items-center justify-between rounded-md border border-gray-300 px-3 py-2">
                        <label
                          htmlFor="medical"
                          className="text-sm font-medium text-gray-700/50"
                        >
                          Medical
                        </label>
                        <div className="flex items-center gap-3">
                          <span
                            className={`text-sm font-medium ${
                              formData.medical
                                ? "text-gray-500"
                                : "text-gray-900"
                            }`}
                          >
                            No
                          </span>
                          <button
                            type="button"
                            id="medical"
                            onClick={() =>
                              setFormData({
                                ...formData,
                                medical: !formData.medical,
                              })
                            }
                            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
                              formData.medical ? "bg-indigo-600" : "bg-gray-200"
                            }`}
                            role="switch"
                            aria-checked={formData.medical}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                formData.medical
                                  ? "translate-x-5"
                                  : "translate-x-0"
                              }`}
                            />
                          </button>
                          <span
                            className={`text-sm font-medium ${
                              formData.medical
                                ? "text-gray-900"
                                : "text-gray-500"
                            }`}
                          >
                            Yes
                          </span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="enableCustomDateRange"
                        className="mb-1 block text-sm font-medium text-gray-700"
                      >
                        Enable Custom Date Range for Attendance
                      </label>
                      <div className="flex items-center justify-between rounded-md border border-gray-300 px-3 py-2">
                        <label
                          htmlFor="enableCustomDateRange"
                          className="text-sm font-medium text-gray-700/50"
                        >
                          Custom Date Range
                        </label>
                        <div className="flex items-center gap-3">
                          <span
                            className={`text-sm font-medium ${
                              formData.enableCustomDateRange
                                ? "text-gray-500"
                                : "text-gray-900"
                            }`}
                          >
                            No
                          </span>
                          <button
                            type="button"
                            id="enableCustomDateRange"
                            onClick={() => {
                              const newValue = !formData.enableCustomDateRange;
                              setFormData({ 
                                ...formData, 
                                enableCustomDateRange: newValue,
                                previousMonthDay: newValue ? formData.previousMonthDay : undefined,
                                currentMonthDay: newValue ? formData.currentMonthDay : undefined,
                              });
                            }}
                            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
                              formData.enableCustomDateRange ? "bg-indigo-600" : "bg-gray-200"
                            }`}
                            role="switch"
                            aria-checked={formData.enableCustomDateRange}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                formData.enableCustomDateRange
                                  ? "translate-x-5"
                                  : "translate-x-0"
                              }`}
                            />
                          </button>
                          <span
                            className={`text-sm font-medium ${
                              formData.enableCustomDateRange
                                ? "text-gray-900"
                                : "text-gray-500"
                            }`}
                          >
                            Yes
                          </span>
                        </div>
                      </div>
                      <p className="mt-1 text-xs text-gray-500">
                        Enable to set custom attendance date range (e.g., 26th of previous month to 25th of current month)
                      </p>
                    </div>

                    {formData.enableCustomDateRange && (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="previousMonthDay"
                            className="mb-1 block text-sm font-medium text-gray-700"
                          >
                            Previous Month Day <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            id="previousMonthDay"
                            required={formData.enableCustomDateRange}
                            min="1"
                            max="31"
                            value={formData.previousMonthDay || ""}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                previousMonthDay: e.target.value ? Number(e.target.value) : undefined,
                              })
                            }
                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                            placeholder="e.g., 26"
                          />
                          <p className="mt-1 text-xs text-gray-500">
                            Starting day from previous month (1-31)
                          </p>
                        </div>
                        <div>
                          <label
                            htmlFor="currentMonthDay"
                            className="mb-1 block text-sm font-medium text-gray-700"
                          >
                            Current Month Day <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            id="currentMonthDay"
                            required={formData.enableCustomDateRange}
                            min="1"
                            max="31"
                            value={formData.currentMonthDay || ""}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                currentMonthDay: e.target.value ? Number(e.target.value) : undefined,
                              })
                            }
                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                            placeholder="e.g., 25"
                          />
                          <p className="mt-1 text-xs text-gray-500">
                            Ending day of current month (1-31)
                          </p>
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <label className="block text-sm font-medium text-gray-700">
                          Designations *
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setFormData({
                              ...formData,
                              designations: [
                                ...formData.designations,
                                { designation: "", basicPay: "" },
                              ],
                            });
                          }}
                          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                        >
                          + Add Designation
                        </button>
                      </div>
                      <div className="space-y-3">
                        {formData.designations.map((des, index) => (
                          <div key={index} className="flex gap-2 items-start">
                            <div className="flex-1">
                              <input
                                type="text"
                                required
                                value={des.designation}
                                onChange={(e) => {
                                  const newDesignations = formData.designations.map((item, i) =>
                                    i === index
                                      ? { ...item, designation: e.target.value }
                                      : item
                                  );
                                  setFormData({
                                    ...formData,
                                    designations: newDesignations,
                                  });
                                }}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                                placeholder="Enter designation"
                              />
                            </div>
                            <div className="flex-1">
                              <input
                                type="text"
                                required
                                value={des.basicPay}
                                onChange={(e) => {
                                  const newDesignations = formData.designations.map((item, i) =>
                                    i === index
                                      ? { ...item, basicPay: e.target.value }
                                      : item
                                  );
                                  setFormData({
                                    ...formData,
                                    designations: newDesignations,
                                  });
                                }}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                                placeholder="Enter basic pay"
                              />
                            </div>
                            {formData.designations.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const newDesignations = formData.designations.filter(
                                    (_, i) => i !== index
                                  );
                                  setFormData({
                                    ...formData,
                                    designations: newDesignations,
                                  });
                                }}
                                className="px-3 py-2 text-red-600 hover:text-red-700"
                                title="Remove designation"
                              >
                                <X size={20} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setShowModal(false)}
                        disabled={isSubmitting}
                        className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
                      >
                        {isSubmitting
                          ? "Saving..."
                          : selectedClientCompany
                          ? "Update"
                          : "Create"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && selectedClientCompany && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex min-h-screen items-center justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
              <div
                className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
                onClick={() => setShowDeleteConfirm(false)}
              ></div>
              <div className="inline-block transform overflow-hidden rounded-lg bg-white text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:align-middle">
                <div className="bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mt-3 text-center sm:mt-0 sm:text-left">
                      <h3 className="text-lg font-medium leading-6 text-gray-900">
                        Delete Client Company
                      </h3>
                      <div className="mt-2">
                        <p className="text-sm text-gray-500">
                          Are you sure you want to delete{" "}
                          <span className="font-semibold">
                            {selectedClientCompany.clientCompanyName}
                          </span>
                          ? This action cannot be undone.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                  <button
                    type="button"
                    onClick={confirmDelete}
                    disabled={
                      deletingId === selectedClientCompany.id.toString()
                    }
                    className="inline-flex w-full justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    {deletingId === selectedClientCompany.id.toString()
                      ? "Deleting..."
                      : "Delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="mt-3 inline-flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:ml-3 sm:mt-0 sm:w-auto sm:text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
};

export default ClientCompanyPage;
