/* eslint-disable import/no-extraneous-dependencies */
import { Download, Edit, Eye, FileSpreadsheet, Plus, Trash2, User, Phone, MapPin, Calendar } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import Link from "next/link";
import Image from "next/image";

import type { Biodata, QueryBiodataDto } from '../types/biodata';
import { biodataApi } from '../utils/biodata-api';
import { useAuth } from '../context/auth-context';

interface BiodataListProps {
  onEdit: (biodata: Biodata) => void;
  onAdd: () => void;
  onView: (biodata: Biodata) => void;
}

export default function BiodataList({
  onEdit,
  onAdd,
  onView,
}: BiodataListProps) {
  const { user, logout } = useAuth();
  const [biodataList, setBiodataList] = useState<Biodata[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [biodataToDelete, setBiodataToDelete] = useState<Biodata | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingAadharId, setDownloadingAadharId] = useState<string | null>(null);
  const [isExportingCsv, setIsExportingCsv] = useState(false);

  const limit = 10;

  const fetchBiodata = async (page: number = 1, search: string = '') => {
    try {
      setLoading(true);
      setError(null);

      const query: QueryBiodataDto = {
        page,
        limit,
        search: search || undefined,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      };

      const response = await biodataApi.getAll(query);
      setBiodataList(response.data);
      setTotalRecords(response.total);
      setTotalPages(Math.ceil(response.total / limit));
      setCurrentPage(page);
    } catch (err) {
      setError('Failed to fetch biodata records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBiodata();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchBiodata(1, searchTerm);
  };

  const handleDelete = (biodata: Biodata) => {
    setBiodataToDelete(biodata);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!biodataToDelete) return;
    try {
      setDeletingId(biodataToDelete.id);
      await biodataApi.delete(biodataToDelete.id);
      await fetchBiodata(currentPage, searchTerm);
      setShowDeleteConfirm(false);
      setBiodataToDelete(null);
    } catch (err) {
      setError('Failed to delete biodata record');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDownloadPdf = async (biodata: Biodata) => {
    try {
      setDownloadingId(biodata.id);
      await biodataApi.downloadPdf(
        biodata.id,
        `biodata-${biodata.employeeId || biodata.id}.pdf`
      );
    } catch (err) {
      setError('Failed to download PDF');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadAadharPdf = async (biodata: Biodata) => {
    try {
      setDownloadingAadharId(biodata.id);
      await biodataApi.downloadAadharPdf(
        biodata.id,
        `aadhar-${biodata.employeeId || biodata.id}.pdf`
      );
    } catch (err) {
      setError('Failed to download Aadhar PDF');
    } finally {
      setDownloadingAadharId(null);
    }
  };

  const handleExportCsv = async () => {
    try {
      setIsExportingCsv(true);
      await biodataApi.exportCsv();
    } catch (err) {
      setError('Failed to export CSV');
    } finally {
      setIsExportingCsv(false);
    }
  };

  const handlePageChange = (page: number) => {
    fetchBiodata(page, searchTerm);
  };

  if (loading && biodataList.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <>
      <header className="bg-white shadow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-2">
            <Image
              src="/logo.png"
              alt="logo"
              className="h-20 w-auto"
              width={100}
              height={50}
            />
            <div className="flex w-full items-center justify-between space-x-4 md:w-auto">
              <div className="flex items-center gap-4">
                <Link href="/" className="text-blue-600 font-semibold">
                  Biodata
                </Link>
                <Link href="/gunman" className="text-gray-600 hover:text-blue-600">
                  Gunman
                </Link>
              </div>
              <span className="text-gray-700">
                Welcome, {user?.firstName} {user?.lastName}
              </span>
              <button
                onClick={logout}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-0 py-6 sm:px-6 lg:px-8">
        <div className="px-0 py-6 sm:px-4">
          <div className="mb-8 text-center">
            <div className="flex items-center justify-center mb-4">
              <User className="h-8 w-8 text-blue-600 mr-2" />
              <h1 className="text-2xl font-bold text-gray-900">Biodata Management</h1>
            </div>
            <p className="text-gray-600">
              Manage security personnel biodata and generate comprehensive reports.
            </p>
          </div>

          {/* Records Table */}
          <div className="mt-8 rounded-lg bg-white shadow">
            <div className="border-b border-gray-200 px-4 py-4">
              <div className="flex items-center justify-between">
                <h3 className="hidden text-lg font-medium text-gray-900 md:block">
                  <User className="inline h-5 w-5 mr-2" />
                  Biodata Records
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportCsv}
                    disabled={isExportingCsv}
                    className="flex items-center rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                  >
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    {isExportingCsv ? 'Exporting...' : 'Export CSV'}
                  </button>
                  <button
                    onClick={onAdd}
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
                      <User className="inline h-4 w-4 mr-1" />
                      Employee
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      <Phone className="inline h-4 w-4 mr-1" />
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      <MapPin className="inline h-4 w-4 mr-1" />
                      Employment
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      <Calendar className="inline h-4 w-4 mr-1" />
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
                      <td colSpan={5} className="px-6 py-12 text-center">
                        <div className="flex justify-center">
                          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600"></div>
                        </div>
                      </td>
                    </tr>
                  ) : biodataList.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-6 py-12 text-center text-gray-500"
                      >
                        No biodata records found
                      </td>
                    </tr>
                  ) : (
                    biodataList.map((biodata) => (
                      <tr key={biodata.id} className="hover:bg-gray-50">
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center">
                            {biodata.photo ? (
                              <img
                                className="h-10 w-10 rounded-full object-cover"
                                src={biodata.photo}
                                alt={biodata.name}
                              />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300">
                                <span className="text-sm font-medium text-gray-600">
                                  {biodata.name.charAt(0).toUpperCase()}
                                </span>
                              </div>
                            )}
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">
                                {biodata.name}
                              </div>
                              <div className="text-sm text-gray-500">
                                {biodata.employeeId || 'No ID'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="text-sm text-gray-900">
                            {biodata.mobileNumber}
                          </div>
                          <div className="text-sm text-gray-500">
                            {biodata.aadharNumber}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="text-sm text-gray-900">{biodata.post}</div>
                          <div className="text-sm text-gray-500">
                            {biodata.unitDeployedAt}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                          {new Date(biodata.createdAt).toLocaleDateString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              onClick={() => onView(biodata)}
                              className="text-blue-600 hover:text-blue-900"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => onEdit(biodata)}
                              className="text-indigo-600 hover:text-indigo-900"
                              title="Edit Biodata"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDownloadPdf(biodata)}
                              disabled={downloadingId === biodata.id}
                              className="text-green-600 hover:text-green-900 disabled:opacity-50"
                              title="Download Biodata PDF"
                            >
                              {downloadingId === biodata.id ? (
                                <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-green-600"></div>
                              ) : (
                                <Download className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              onClick={() => handleDownloadAadharPdf(biodata)}
                              disabled={downloadingAadharId === biodata.id}
                              className="text-purple-600 hover:text-purple-900 disabled:opacity-50"
                              title="Download Aadhar PDF"
                            >
                              {downloadingAadharId === biodata.id ? (
                                <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-purple-600"></div>
                              ) : (
                                <FileSpreadsheet className="h-4 w-4" />
                              )}
                            </button>
                            {user?.role?.id === "1" && (
                              <button
                                onClick={() => handleDelete(biodata)}
                                disabled={deletingId === biodata.id}
                                className="text-red-600 hover:text-red-900 disabled:opacity-50"
                                title="Delete Biodata"
                              >
                                {deletingId === biodata.id ? (
                                  <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-red-600"></div>
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </button>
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
                            <span key="ellipsis1" className="px-3 py-2 text-sm text-gray-400">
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
                              className="rounded-md px-3 py-2 text-sm font-medium border border-blue-600 bg-blue-600 text-white"
                            >
                              {currentPage}
                            </button>
                          );
                        }

                        // Show ellipsis after current page if needed
                        if (currentPage < totalPages - 1) {
                          pages.push(
                            <span key="ellipsis2" className="px-3 py-2 text-sm text-gray-400">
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

          {error && (
            <div className="mt-4 rounded border border-red-400 bg-red-100 p-4 text-red-700">
              {error}
            </div>
          )}
        </div>
      </main>
      {showDeleteConfirm && biodataToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-screen items-center justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
            <div
              className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
              onClick={() => {
                if (deletingId !== biodataToDelete.id) {
                  setShowDeleteConfirm(false);
                  setBiodataToDelete(null);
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
                    <h3 className="text-lg font-medium text-gray-900">Delete Biodata</h3>
                    <div className="mt-2">
                      <p className="text-sm text-gray-500">
                        Are you sure you want to delete <strong>{biodataToDelete.name}</strong>? This action cannot be undone.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={deletingId === biodataToDelete.id}
                  className="inline-flex w-full justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-red-700 disabled:opacity-50 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  {deletingId === biodataToDelete.id ? 'Deleting...' : 'Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setBiodataToDelete(null);
                  }}
                  disabled={deletingId === biodataToDelete.id}
                  className="mt-3 inline-flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50 sm:ml-3 sm:mt-0 sm:w-auto sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
