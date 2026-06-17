/* eslint-disable import/no-extraneous-dependencies */
import {
  Download,
  Edit,
  Eye,
  FileSpreadsheet,
  Plus,
  Trash2,
  Shield,
  Calendar,
  MapPin,
  Phone,
  User,
  IdCardLanyard,
  CreditCard,
  Filter,
} from "lucide-react";
import React, { useEffect, useState, useRef } from "react";

import { ProtectedRoute } from "../components/AuthGuard";
import GunmanForm from "../components/GunmanForm";
import GunmanView from "../components/GunmanView";
import PfEsicModal from "../components/PfEsicModal";
import BankingModal from "../components/BankingModal";
import Header from "../components/Header";
import type { Gunman, CreateGunmanDto, QueryGunmanDto } from "../types/gunman";
import { useAuth } from "../context/auth-context";
import { gunmanApi } from "../utils/gunman-api";
import { companyApi } from "../utils/company-api";

type ViewMode = "list" | "form" | "view";

const Index = () => {
  const { user } = useAuth();
  const [, setIsExportingCsv] = useState(false);
  const [gunmanList, setGunmanList] = useState<Gunman[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [selectedGunman, setSelectedGunman] = useState<Gunman | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingAadharId, setDownloadingAadharId] = useState<string | null>(
    null
  );
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [gunmanToDelete, setGunmanToDelete] = useState<Gunman | null>(null);
  const [showPfEsicModal, setShowPfEsicModal] = useState(false);
  const [selectedGunmanForPfEsic, setSelectedGunmanForPfEsic] =
    useState<Gunman | null>(null);
  const [pfEsicData, setPfEsicData] = useState<{
    uan?: string;
    pf?: string;
    esic?: string;
  }>({});
  const [isSubmittingPfEsic, setIsSubmittingPfEsic] = useState(false);
  const [showBankingModal, setShowBankingModal] = useState(false);
  const [selectedGunmanForBanking, setSelectedGunmanForBanking] =
    useState<Gunman | null>(null);
  const [bankingData, setBankingData] = useState<{
    bankName?: string;
    accountNo?: string;
    accountHolderName?: string;
    method?: "DCR" | "NEFT";
    ifscCode?: string;
    bankAddress?: string;
  }>({});
  const [isSubmittingBanking, setIsSubmittingBanking] = useState(false);
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string>("all");
  const [areas, setAreas] = useState<string[]>([]);
  const [showAreaFilter, setShowAreaFilter] = useState(false);
  const [openActionMenuId, setOpenActionMenuId] = useState<string | null>(null);
  const filterDropdownRef = useRef<HTMLDivElement>(null);

  const limit = 10;
  const isAdmin = user?.role?.id === "1";

  const fetchGunman = async (
    page: number = 1,
    search: string = "",
    areaFilter?: string
  ) => {
    try {
      setLoading(true);
      setError(null);

      const query: QueryGunmanDto = {
        page,
        limit,
        search: search || undefined,
        sortBy: "createdAt",
        sortOrder: "desc",
      };

      // Only add area filter if:
      // 1. Admin and a specific area is selected (not "all")
      // 2. Non-admin and user has an area
      const filterToUse = areaFilter !== undefined ? areaFilter : selectedAreaFilter;
      if (isAdmin) {
        if (filterToUse !== "all") {
          query.area = filterToUse;
        }
      } else if (user?.area) {
        query.area = user.area;
      }

      const response = await gunmanApi.getAll(query);
      setGunmanList(response.data);
      setTotalRecords(response.total);
      setTotalPages(Math.ceil(response.total / limit));
      setCurrentPage(page);
    } catch (err) {
      setError("Failed to fetch gunman records");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchGunman();
    }
  }, [user?.area, selectedAreaFilter]);

  useEffect(() => {
    if (isAdmin) {
      const fetchAreas = async () => {
        try {
          const areasList = await companyApi.getAreas();
          setAreas(areasList);
        } catch (error) {
          console.error("Failed to fetch areas:", error);
        }
      };
      fetchAreas();
    }
  }, [isAdmin]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        filterDropdownRef.current &&
        !filterDropdownRef.current.contains(event.target as Node)
      ) {
        setShowAreaFilter(false);
      }
    };

    if (showAreaFilter) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showAreaFilter]);

  useEffect(() => {
    const handleClickOutsideActionMenu = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest("[data-action-menu='true']")) {
        setOpenActionMenuId(null);
      }
    };

    if (openActionMenuId) {
      document.addEventListener("mousedown", handleClickOutsideActionMenu);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutsideActionMenu);
    };
  }, [openActionMenuId]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchGunman(1, searchTerm);
  };

  const handlePageChange = (page: number) => {
    fetchGunman(page, searchTerm);
  };

  const handleAdd = () => {
    setSelectedGunman(null);
    setViewMode("form");
    setError(null);
  };

  const handleEdit = (gunman: Gunman) => {
    setSelectedGunman(gunman);
    setViewMode("form");
    setError(null);
  };

  const handleView = (gunman: Gunman) => {
    setSelectedGunman(gunman);
    setViewMode("view");
    setError(null);
  };

  const handleBackToList = () => {
    setViewMode("list");
    setSelectedGunman(null);
    setError(null);
  };

  const handleDelete = (gunman: Gunman) => {
    setGunmanToDelete(gunman);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!gunmanToDelete) return;

    try {
      setDeletingId(String(gunmanToDelete.id));
      await gunmanApi.delete(String(gunmanToDelete.id));
      await fetchGunman(currentPage, searchTerm);
      setShowDeleteConfirm(false);
      setGunmanToDelete(null);
    } catch (err) {
      setError("Failed to delete gunman record");
    } finally {
      setDeletingId(null);
    }
  };

  const handleFormSubmit = async (data: CreateGunmanDto) => {
    try {
      setIsSubmitting(true);
      setError(null);

      if (selectedGunman) {
        await gunmanApi.update(String(selectedGunman.id), data);
      } else {
        await gunmanApi.create(data);
      }

      setViewMode("list");
      setSelectedGunman(null);
      await fetchGunman(currentPage, searchTerm);
    } catch (err: any) {
      setError(
        err.response?.data?.message || "An error occurred while saving gunman"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadPdf = async (gunman: Gunman) => {
    try {
      setDownloadingId(String(gunman.id));
      await gunmanApi.downloadPdf(
        String(gunman.id),
        `gunman-${gunman.employeeId || gunman.id}.pdf`
      );
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to download PDF");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadAadharPdf = async (gunman: Gunman) => {
    try {
      setDownloadingAadharId(String(gunman.id));
      await gunmanApi.downloadAadharPdf(
        String(gunman.id),
        `aadhar-${gunman.employeeId || gunman.id}.pdf`
      );
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to download Aadhar PDF");
    } finally {
      setDownloadingAadharId(null);
    }
  };

  const handleExportCsv = async () => {
    try {
      setIsExportingCsv(true);
      await gunmanApi.exportCsv();
    } catch (error) {
      console.error("Failed to export CSV:", error);
    } finally {
      setIsExportingCsv(false);
    }
  };

  const handlePfEsic = async (gunman: Gunman) => {
    try {
      setSelectedGunmanForPfEsic(gunman);
      // Get PF ESIC data from the gunman record itself
      setPfEsicData({
        uan: gunman.uan || "",
        pf: gunman.pf || "",
        esic: gunman.esic || "",
      });
    } catch (error) {
      console.error("Failed to load PF ESIC data:", error);
      setPfEsicData({});
    }
    setShowPfEsicModal(true);
  };

  const handlePfEsicSubmit = async (data: {
    uan?: string;
    pf?: string;
    esic?: string;
  }) => {
    if (!selectedGunmanForPfEsic) return;

    try {
      setIsSubmittingPfEsic(true);
      // Update gunman with PF ESIC data using normal update API
      await gunmanApi.update(String(selectedGunmanForPfEsic.id), {
        uan: data.uan,
        pf: data.pf,
        esic: data.esic,
      });
      setShowPfEsicModal(false);
      setSelectedGunmanForPfEsic(null);
      setPfEsicData({});
      // Refresh the gunman list to show updated data
      await fetchGunman(currentPage, searchTerm);
    } catch (error) {
      console.error("Failed to update PF ESIC data:", error);
      setError("Failed to update PF ESIC data");
    } finally {
      setIsSubmittingPfEsic(false);
    }
  };

  const handleClosePfEsicModal = () => {
    setShowPfEsicModal(false);
    setSelectedGunmanForPfEsic(null);
    setPfEsicData({});
  };

  const handleBanking = async (gunman: Gunman) => {
    try {
      setSelectedGunmanForBanking(gunman);
      // Get banking data from the gunman record itself
      setBankingData({
        bankName: gunman.bankName || "",
        accountNo: gunman.accountNo || "",
        accountHolderName: (gunman as any).accountHolderName || "",
        method: (gunman as any).method || undefined,
        ifscCode: gunman.ifscCode || "",
        bankAddress: gunman.bankAddress || "",
      });
    } catch (error) {
      console.error("Failed to load banking data:", error);
      setBankingData({});
    }
    setShowBankingModal(true);
  };

  const handleBankingSubmit = async (data: {
    bankName?: string;
    accountNo?: string;
    accountHolderName?: string;
    method?: "DCR" | "NEFT";
    ifscCode?: string;
    bankAddress?: string;
  }) => {
    if (!selectedGunmanForBanking) return;

    try {
      setIsSubmittingBanking(true);
      // Update gunman with banking data using normal update API
      await gunmanApi.update(
        String(selectedGunmanForBanking.id),
        {
          bankName: data.bankName,
          accountNo: data.accountNo,
          accountHolderName: data.accountHolderName,
          method: data.method,
          ifscCode: data.ifscCode,
          bankAddress: data.bankAddress,
        } as any
      );
      setShowBankingModal(false);
      setSelectedGunmanForBanking(null);
      setBankingData({});
      // Refresh the gunman list to show updated data
      await fetchGunman(currentPage, searchTerm);
    } catch (error) {
      console.error("Failed to update banking data:", error);
      setError("Failed to update banking details");
    } finally {
      setIsSubmittingBanking(false);
    }
  };

  const handleCloseBankingModal = () => {
    setShowBankingModal(false);
    setSelectedGunmanForBanking(null);
    setBankingData({});
  };

  const renderContent = () => {
    switch (viewMode) {
      case "form":
        return (
          <GunmanForm
            gunman={selectedGunman || undefined}
            onSubmit={handleFormSubmit}
            onCancel={handleBackToList}
            isLoading={isSubmitting}
          />
        );
      case "view":
        return selectedGunman ? (
          <GunmanView
            gunman={selectedGunman}
            onEdit={handleEdit}
            onBack={handleBackToList}
            onDownloadPdf={handleDownloadPdf}
            onDownloadAadharPdf={handleDownloadAadharPdf}
            isDownloadingPdf={downloadingId === selectedGunman?.id}
            isDownloadingAadharPdf={downloadingAadharId === selectedGunman?.id}
          />
        ) : null;
      case "list":
      default:
        return renderGunmanList();
    }
  };

  const renderGunmanList = () => (
    <>
      <Header currentPage="gunman" />

      <main className="mx-auto max-w-7xl px-0 py-6 sm:px-6 lg:px-8">
        <div className="px-0 py-6 sm:px-4">
          <div className="mb-8 text-center">
            <div className="mb-4 flex items-center justify-center">
              <h1 className="text-2xl font-bold text-gray-900">
                Gunman {user?.area ? `(${user?.area})` : ""}
              </h1>
            </div>
            <p className="text-gray-600">
              Manage security personnel with gun licenses and generate
              comprehensive reports.
            </p>
          </div>

          {/* Records Table */}
          <div className="mt-8 rounded-lg bg-white shadow">
            <div className="border-b border-gray-200 px-4 py-4">
              <div className="flex items-center justify-between">
                <h3 className="hidden text-lg font-medium text-gray-900 md:block">
                  <Shield className="mr-2 inline h-5 w-5" />
                  Gunman Records
                </h3>
                <div className="flex items-center gap-2">
                  
                  <button
                    onClick={handleExportCsv}
                    className="flex items-center rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    Export CSV
                  </button>
                  <button
                    onClick={handleAdd}
                    className="flex items-center rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add New
                  </button>
                  {isAdmin && (
                    <div className="relative" ref={filterDropdownRef}>
                      <button
                        onClick={() => setShowAreaFilter(!showAreaFilter)}
                        className="flex items-center rounded-md bg-gray-600 px-2.5 py-3 text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                      >
                        <Filter className="h-4 w-4" />
                      </button>
                      {showAreaFilter && (
                        <div className="absolute right-0 z-10 mt-2 w-48 rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5">
                          <div className="py-1">
                            <button
                              onClick={() => {
                                setSelectedAreaFilter("all");
                                setShowAreaFilter(false);
                                fetchGunman(1, searchTerm, "all");
                              }}
                              className={`block w-full px-4 py-2 text-left text-sm ${
                                selectedAreaFilter === "all"
                                  ? "bg-blue-50 text-blue-700"
                                  : "text-gray-700 hover:bg-gray-100"
                              }`}
                            >
                              All Areas
                            </button>
                            {areas.map((area) => (
                              <button
                                key={area}
                                onClick={() => {
                                  setSelectedAreaFilter(area);
                                  setShowAreaFilter(false);
                                  fetchGunman(1, searchTerm, area);
                                }}
                                className={`block w-full px-4 py-2 text-left text-sm ${
                                  selectedAreaFilter === area
                                    ? "bg-blue-50 text-blue-700"
                                    : "text-gray-700 hover:bg-gray-100"
                                }`}
                              >
                                {area}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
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
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-md bg-gray-600 px-6 py-2 text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Search
                </button>
              </form>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      <User className="mr-1 inline h-4 w-4" />
                      Gunman
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      <Phone className="mr-1 inline h-4 w-4" />
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      <Shield className="mr-1 inline h-4 w-4" />
                      License Info
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      <MapPin className="mr-1 inline h-4 w-4" />
                      Deployment
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      <Calendar className="mr-1 inline h-4 w-4" />
                      Created
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center">
                        <div className="flex justify-center">
                          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600"></div>
                        </div>
                      </td>
                    </tr>
                  ) : gunmanList.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-12 text-center text-gray-500"
                      >
                        No gunman records found
                      </td>
                    </tr>
                  ) : (
                    gunmanList.map((gunman) => (
                      <tr key={gunman.id} className="hover:bg-gray-50">
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center">
                            {gunman.photo ? (
                              <img
                                className="h-10 w-10 rounded-full object-cover"
                                src={gunman.photo}
                                alt={gunman.name}
                              />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300">
                                <span className="text-sm font-medium text-gray-600">
                                  {gunman.name.charAt(0).toUpperCase()}
                                </span>
                              </div>
                            )}
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">
                                {gunman.name}
                              </div>
                              <div className="text-sm text-gray-500">
                                {gunman.employeeId || "No ID"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="text-sm text-gray-900">
                            {gunman.mobileNumber}
                          </div>
                          <div className="text-sm text-gray-500">
                            {gunman.aadharNumber}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="text-sm text-gray-900">
                            {gunman.gunLicenseNo || "No License"}
                          </div>
                          <div className="text-sm text-gray-500">
                            {gunman.licenseValidUpto
                              ? `Valid until ${new Date(
                                  gunman.licenseValidUpto
                                ).toLocaleDateString()}`
                              : "No expiry date"}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="text-sm text-gray-900">
                            {gunman.post}
                          </div>
                          <div className="text-sm text-gray-500">
                            {gunman.unitDeployedAt}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                          {new Date(gunman.createdAt).toLocaleDateString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                          <div
                            className="relative inline-block text-left"
                            data-action-menu="true"
                          >
                            <button
                              onClick={() =>
                                setOpenActionMenuId((prev) =>
                                  prev === String(gunman.id)
                                    ? null
                                    : String(gunman.id)
                                )
                              }
                              className="rounded-md p-1 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                              title="More actions"
                            >
                              <svg
                                className="h-5 w-5"
                                viewBox="0 0 24 24"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <circle cx="6" cy="12" r="1.75" fill="currentColor" />
                                <circle cx="12" cy="12" r="1.75" fill="currentColor" />
                                <circle cx="18" cy="12" r="1.75" fill="currentColor" />
                              </svg>
                            </button>
                            {openActionMenuId === String(gunman.id) && (
                              <div className="absolute right-0 z-20 mt-2 w-56 rounded-md border border-gray-200 bg-white py-1 shadow-lg">
                                <button
                                  onClick={() => {
                                    handleView(gunman);
                                    setOpenActionMenuId(null);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                >
                                  <Eye className="h-4 w-4 text-blue-600" /> View
                                </button>
                                <button
                                  onClick={() => {
                                    handleEdit(gunman);
                                    setOpenActionMenuId(null);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                >
                                  <Edit className="h-4 w-4 text-indigo-600" /> Edit
                                </button>
                                <button
                                  onClick={() => {
                                    handleDownloadPdf(gunman);
                                    setOpenActionMenuId(null);
                                  }}
                                  disabled={downloadingId === String(gunman.id)}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                  <Download className="h-4 w-4 text-green-600" /> Gunman
                                  PDF
                                </button>
                                <button
                                  onClick={() => {
                                    handleDownloadAadharPdf(gunman);
                                    setOpenActionMenuId(null);
                                  }}
                                  disabled={downloadingAadharId === String(gunman.id)}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                  <FileSpreadsheet className="h-4 w-4 text-purple-600" />
                                  Aadhar PDF
                                </button>
                                {user?.role?.id === "1" && (
                                  <>
                                    <button
                                      onClick={() => {
                                        handlePfEsic(gunman);
                                        setOpenActionMenuId(null);
                                      }}
                                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                    >
                                      <IdCardLanyard className="h-4 w-4 text-blue-600" />
                                      PF / ESIC
                                    </button>
                                    <button
                                      onClick={() => {
                                        handleBanking(gunman);
                                        setOpenActionMenuId(null);
                                      }}
                                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                    >
                                      <CreditCard className="h-4 w-4 text-indigo-600" />
                                      Banking
                                    </button>
                                    <button
                                      onClick={() => {
                                        handleDelete(gunman);
                                        setOpenActionMenuId(null);
                                      }}
                                      disabled={deletingId === String(gunman.id)}
                                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                                    >
                                      <Trash2 className="h-4 w-4" /> Delete
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="border-t border-gray-200 px-4 py-4">
                <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
                  <div className="text-sm text-gray-700">
                    Showing {(currentPage - 1) * limit + 1} to{" "}
                    {Math.min(currentPage * limit, totalRecords)} of{" "}
                    {totalRecords} results
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Previous
                    </button>

                    {(() => {
                      const pages = [];

                      if (totalPages <= 4) {
                        // Show all pages if 4 or fewer
                        for (let page = 1; page <= totalPages; page++) {
                          pages.push(
                            <button
                              key={page}
                              onClick={() => handlePageChange(page)}
                              className={`rounded-md px-3 py-2 text-sm font-medium ${
                                page === currentPage
                                  ? "border border-blue-600 bg-blue-600 text-white"
                                  : "border border-gray-300 bg-white text-gray-500 hover:bg-gray-50"
                              }`}
                            >
                              {page}
                            </button>
                          );
                        }
                      } else {
                        // Always show first page
                        pages.push(
                          <button
                            key={1}
                            onClick={() => handlePageChange(1)}
                            className={`rounded-md px-3 py-2 text-sm font-medium ${
                              1 === currentPage
                                ? "border border-blue-600 bg-blue-600 text-white"
                                : "border border-gray-300 bg-white text-gray-500 hover:bg-gray-50"
                            }`}
                          >
                            1
                          </button>
                        );

                        // Show ellipsis before current page if needed
                        if (currentPage > 2) {
                          pages.push(
                            <span
                              key="ellipsis1"
                              className="px-3 py-2 text-sm text-gray-400"
                            >
                              ...
                            </span>
                          );
                        }

                        // Show current page if it's not first or last
                        if (currentPage > 1 && currentPage < totalPages) {
                          pages.push(
                            <button
                              key={currentPage}
                              onClick={() => handlePageChange(currentPage)}
                              className="rounded-md border border-blue-600 bg-blue-600 px-3 py-2 text-sm font-medium text-white"
                            >
                              {currentPage}
                            </button>
                          );
                        }

                        // Show ellipsis after current page if needed
                        if (currentPage < totalPages - 1) {
                          pages.push(
                            <span
                              key="ellipsis2"
                              className="px-3 py-2 text-sm text-gray-400"
                            >
                              ...
                            </span>
                          );
                        }

                        // Always show last page if different from first
                        if (totalPages > 1) {
                          pages.push(
                            <button
                              key={totalPages}
                              onClick={() => handlePageChange(totalPages)}
                              className={`rounded-md px-3 py-2 text-sm font-medium ${
                                totalPages === currentPage
                                  ? "border border-blue-600 bg-blue-600 text-white"
                                  : "border border-gray-300 bg-white text-gray-500 hover:bg-gray-50"
                              }`}
                            >
                              {totalPages}
                            </button>
                          );
                        }
                      }

                      return pages;
                    })()}

                    <button
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        {/* Error Toast */}
        {error && (
          <div className="fixed right-4 top-4 z-50 max-w-md">
            <div className="rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700 shadow-lg">
              <div className="flex items-center justify-between">
                <span>{error}</span>
                <button
                  onClick={() => setError(null)}
                  className="ml-4 text-red-500 hover:text-red-700"
                >
                  ×
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="">{renderContent()}</div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && gunmanToDelete && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex min-h-screen items-center justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
              <div
                className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
                onClick={() => setShowDeleteConfirm(false)}
              ></div>
              <div className="inline-block transform overflow-hidden rounded-lg bg-white text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:align-middle">
                <div className="bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
                      <Trash2 className="h-6 w-6 text-red-600" />
                    </div>
                    <div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
                      <h3 className="text-lg font-medium text-gray-900">
                        Delete Gunman Record
                      </h3>
                      <div className="mt-2">
                        <p className="text-sm text-gray-500">
                          Are you sure you want to delete{" "}
                          <strong>{gunmanToDelete.name}</strong>? This action
                          cannot be undone.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                  <button
                    type="button"
                    onClick={confirmDelete}
                    disabled={deletingId === gunmanToDelete.id}
                    className="inline-flex w-full justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    {deletingId === gunmanToDelete.id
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

        {/* PF ESIC Modal */}
        <PfEsicModal
          isOpen={showPfEsicModal}
          onClose={handleClosePfEsicModal}
          onSubmit={handlePfEsicSubmit}
          initialData={pfEsicData}
          title={`PF ESIC - ${selectedGunmanForPfEsic?.name || ""}`}
          isLoading={isSubmittingPfEsic}
        />

        {/* Banking Modal */}
        <BankingModal
          isOpen={showBankingModal}
          onClose={handleCloseBankingModal}
          onSubmit={handleBankingSubmit}
          initialData={bankingData}
          title={`Banking Details - ${selectedGunmanForBanking?.name || ""}`}
          isLoading={isSubmittingBanking}
        />
      </div>
    </ProtectedRoute>
  );
};

export default Index;
