import React, { useEffect, useState } from 'react';
import { Edit, Plus, Trash2, X } from 'lucide-react';
import { ProtectedRoute } from '../components/AuthGuard';
import Header from '../components/Header';
import { useAuth } from '../context/auth-context';
import { companyApi } from '../utils/company-api';
import { gstBillingClientCompanyApi } from '../utils/gst-billing-client-company-api';
import type {
  CreateGstBillingClientCompanyDto,
  GstBillingClientCompany,
  GstBillingDesignationDetail,
  QueryGstBillingClientCompanyDto,
} from '../types/gst-billing-client-company';

const defaultFormData: CreateGstBillingClientCompanyDto = {
  companyName: '',
  billName: '',
  gstNo: '',
  contactPerson: '',
  mobileNo: '',
  phoneNo: '',
  email: '',
  isActive: true,
  isServiceCharge: false,
  serviceCharges: 0,
  isPf: false,
  pfCharges: 12,
  isEsic: false,
  esicCharges: 3.25,
  designationDetails: [],
  remark: '',
  address: '',
  city: '',
  area: '',
};

export default function GstBillingClientCompanyPage() {
  const { user, isAuthenticated } = useAuth();
  const [records, setRecords] = useState<GstBillingClientCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedRecord, setSelectedRecord] =
    useState<GstBillingClientCompany | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [areas, setAreas] = useState<string[]>([]);
  const [formData, setFormData] =
    useState<CreateGstBillingClientCompanyDto>(defaultFormData);
  const [designationForm, setDesignationForm] = useState({
    designation: '',
    ratePerHead: '',
  });
  const [editingDesignationIndex, setEditingDesignationIndex] = useState<
    number | null
  >(null);

  const limit = 10;
  const isAdmin = user?.role?.id === '1';
  const isAssistant = user?.companyRole === 'assistant';

  const fetchRecords = async (page = 1, search = '') => {
    try {
      setLoading(true);
      setError(null);
      const query: QueryGstBillingClientCompanyDto = {
        page,
        limit,
        search: search || undefined,
        sortBy: 'createdAt',
        sortOrder: 'desc',
        billingType: 'gst',
      };
      const response = await gstBillingClientCompanyApi.getAll(query);
      setRecords(response.data);
      setTotalRecords(response.total);
      setCurrentPage(page);
    } catch (err) {
      setError('Failed to fetch GST billing client companies');
      console.error('fetch GST billing client company error', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const areaList = await companyApi.getAreas();
        setAreas(areaList || []);
      } catch (err) {
        console.error('fetch areas error', err);
      }
    };
    fetchAreas();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRecords(1, searchTerm);
  };

  const handleAdd = () => {
    setSelectedRecord(null);
    setFormData(defaultFormData);
    setDesignationForm({ designation: '', ratePerHead: '' });
    setError(null);
    setShowModal(true);
  };

  const handleEdit = (record: GstBillingClientCompany) => {
    setSelectedRecord(record);
    setFormData({
      companyName: record.companyName,
      billName: record.billName,
      gstNo: record.gstNo,
      contactPerson: record.contactPerson || '',
      mobileNo: record.mobileNo || '',
      phoneNo: record.phoneNo || '',
      email: record.email || '',
      isActive: record.isActive,
      isServiceCharge: record.isServiceCharge,
      serviceCharges: record.serviceCharges ?? 0,
      isPf: record.isPf,
      pfCharges: record.pfCharges ?? 12,
      isEsic: record.isEsic,
      esicCharges: record.esicCharges ?? 3.25,
      designationDetails: record.designationDetails || [],
      remark: record.remark || '',
      address: record.address || '',
      city: record.city,
      area: record.area,
    });
    setDesignationForm({ designation: '', ratePerHead: '' });
    setError(null);
    setShowModal(true);
  };

  const handleDelete = (record: GstBillingClientCompany) => {
    setSelectedRecord(record);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!selectedRecord) return;
    try {
      setDeletingId(selectedRecord.id.toString());
      await gstBillingClientCompanyApi.delete(selectedRecord.id.toString());
      await fetchRecords(currentPage, searchTerm);
      setShowDeleteConfirm(false);
      setSelectedRecord(null);
    } catch (err) {
      setError('Failed to delete GST billing client company');
      console.error('delete GST billing client company error', err);
    } finally {
      setDeletingId(null);
    }
  };

  const addDesignation = () => {
    const trimmedDesignation = designationForm.designation.trim();
    const rate = Number(designationForm.ratePerHead);
    if (!trimmedDesignation || Number.isNaN(rate)) {
      return;
    }

    const next: GstBillingDesignationDetail = {
      designation: trimmedDesignation,
      ratePerHead: rate,
    };
    setFormData((prev) => {
      const currentDetails = prev.designationDetails || [];
      if (editingDesignationIndex !== null) {
        const updated = [...currentDetails];
        updated[editingDesignationIndex] = next;
        return { ...prev, designationDetails: updated };
      }
      return { ...prev, designationDetails: [...currentDetails, next] };
    });
    setDesignationForm({ designation: '', ratePerHead: '' });
    setEditingDesignationIndex(null);
  };

  const handleEditDesignation = (index: number) => {
    const detail = formData.designationDetails?.[index];
    if (detail) {
      setDesignationForm({
        designation: detail.designation,
        ratePerHead: String(detail.ratePerHead),
      });
      setEditingDesignationIndex(index);
    }
  };

  const removeDesignation = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      designationDetails: (prev.designationDetails || []).filter(
        (_, idx) => idx !== index,
      ),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const payload: CreateGstBillingClientCompanyDto = {
        ...formData,
        gstNo: (formData.gstNo || '').trim(),
        serviceCharges: formData.isServiceCharge
          ? Number(formData.serviceCharges || 0)
          : 0,
        pfCharges: formData.isPf ? Number(formData.pfCharges || 12) : undefined,
        esicCharges: formData.isEsic
          ? Number(formData.esicCharges || 3.25)
          : undefined,
      };

      if (selectedRecord) {
        await gstBillingClientCompanyApi.update(
          selectedRecord.id.toString(),
          payload,
        );
      } else {
        await gstBillingClientCompanyApi.create(payload);
      }
      await fetchRecords(currentPage, searchTerm);
      setShowModal(false);
      setEditingDesignationIndex(null);
      setSelectedRecord(null);
      setFormData(defaultFormData);
    } catch (err) {
      setError(
        selectedRecord
          ? 'Failed to update GST billing client company'
          : 'Failed to create GST billing client company',
      );
      console.error('save GST billing client company error', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isAuthenticated && !isAdmin && !isAssistant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-md">
          <div className="mb-4 text-6xl text-red-500">🚫</div>
          <h1 className="mb-2 text-2xl font-bold text-gray-900">Access Denied</h1>
          <p className="text-gray-600">
            You don&apos;t have permission to access this page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <Header currentPage="gst-billing-client-company" />
        <main className="mx-auto max-w-7xl px-0 py-6 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-bold text-gray-900">
              GST Billing Client Company
            </h1>
          </div>

          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="rounded-lg bg-white shadow">
            <div className="border-b border-gray-200 px-4 py-4">
              <div className="flex items-center justify-between gap-3">
                <form onSubmit={handleSearch} className="flex flex-1 gap-2">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by company, bill, GST no, city or area"
                    className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-gray-600 px-4 py-2 text-white hover:bg-gray-700"
                  >
                    Search
                  </button>
                </form>
                <button
                  onClick={handleAdd}
                  className="flex items-center rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add New
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-8 text-center text-gray-500">Loading...</div>
              ) : records.length === 0 ? (
                <div className="p-8 text-center text-gray-500">No records found</div>
              ) : (
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                        Company
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                        Bill / GST
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                        City / Area
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
                        Active
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {records.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {item.companyName}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          <div>{item.billName}</div>
                          <div className="text-xs text-gray-500">
                            {item.gstNo || '-'}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {item.city} / {item.area}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {item.isActive ? 'Yes' : 'No'}
                        </td>
                        <td className="px-4 py-3 text-right text-sm">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleEdit(item)}
                              className="rounded bg-blue-600 px-3 py-1 text-white hover:bg-blue-700"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(item)}
                              disabled={deletingId === item.id.toString()}
                              className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {(currentPage > 1 || records.length === limit) && (
              <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3">
                <p className="text-sm text-gray-700">
                  Page {currentPage} ({totalRecords} records)
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => fetchRecords(currentPage - 1, searchTerm)}
                    disabled={currentPage === 1}
                    className="rounded-md border px-3 py-1 text-sm disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => fetchRecords(currentPage + 1, searchTerm)}
                    disabled={records.length < limit}
                    className="rounded-md border px-3 py-1 text-sm disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[95vh] w-full max-w-5xl overflow-y-auto rounded-lg bg-white">
              <div className="flex items-center justify-between border-b px-6 py-4">
                <h2 className="text-xl font-semibold text-gray-900">
                  {selectedRecord ? 'Edit' : 'Add'} GST Billing Client Company
                </h2>
                <button
                  onClick={() => {
                    setShowModal(false);
                    setError(null);
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <div className="p-6">
                {error && (
                  <div className="mb-4 rounded-md bg-red-50 p-4 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Company Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={formData.companyName}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          companyName: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Bill Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={formData.billName}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          billName: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      GST No *
                    </label>
                    <input
                      required
                      type="text"
                      value={formData.gstNo}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, gstNo: e.target.value }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Contact Person
                    </label>
                    <input
                      type="text"
                      value={formData.contactPerson}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          contactPerson: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Mobile No
                    </label>
                    <input
                      type="text"
                      value={formData.mobileNo}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, mobileNo: e.target.value }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Phone No
                    </label>
                    <input
                      type="text"
                      value={formData.phoneNo}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, phoneNo: e.target.value }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      E-Mail
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, email: e.target.value }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Is Active
                    </label>
                    <label className="mt-2 flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.isActive)}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            isActive: e.target.checked,
                          }))
                        }
                      />
                      <span className="text-sm text-gray-700">Active</span>
                    </label>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Is Service Charge?
                    </label>
                    <label className="mt-2 flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.isServiceCharge)}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            isServiceCharge: e.target.checked,
                            serviceCharges: e.target.checked
                              ? prev.serviceCharges || 0
                              : 0,
                          }))
                        }
                      />
                      <span className="text-sm text-gray-700">Enabled</span>
                    </label>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Service Charges (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={formData.serviceCharges ?? 0}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          serviceCharges: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Is PF?
                    </label>
                    <label className="mt-2 flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.isPf)}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            isPf: e.target.checked,
                            pfCharges: e.target.checked ? prev.pfCharges || 12 : 12,
                          }))
                        }
                      />
                      <span className="text-sm text-gray-700">Enabled</span>
                    </label>
                  </div>

                  {formData.isPf && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        PF Charges (%)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={formData.pfCharges ?? 12}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            pfCharges: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Is ESIC?
                    </label>
                    <label className="mt-2 flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.isEsic)}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            isEsic: e.target.checked,
                            esicCharges: e.target.checked
                              ? prev.esicCharges || 3.25
                              : 3.25,
                          }))
                        }
                      />
                      <span className="text-sm text-gray-700">Enabled</span>
                    </label>
                  </div>

                  {formData.isEsic && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        ESIC Charges (%)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={formData.esicCharges ?? 3.25}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            esicCharges: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      City *
                    </label>
                    <input
                      required
                      type="text"
                      value={formData.city}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, city: e.target.value }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Area *
                    </label>
                    <select
                      required
                      value={formData.area}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, area: e.target.value }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    >
                      <option value="">Select area</option>
                      {areas.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="rounded-md border border-gray-200 p-4">
                  <h3 className="mb-3 text-sm font-semibold text-gray-800">
                    Designation Detail For Bill Generation
                  </h3>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <input
                      type="text"
                      placeholder="Designation"
                      value={designationForm.designation}
                      onChange={(e) =>
                        setDesignationForm((prev) => ({
                          ...prev,
                          designation: e.target.value,
                        }))
                      }
                      className="rounded-md border border-gray-300 px-3 py-2"
                    />
                    <input
                      type="number"
                      placeholder="Rate Per Head"
                      value={designationForm.ratePerHead}
                      onChange={(e) =>
                        setDesignationForm((prev) => ({
                          ...prev,
                          ratePerHead: e.target.value,
                        }))
                      }
                      className="rounded-md border border-gray-300 px-3 py-2"
                    />
                    <button
                      type="button"
                      onClick={addDesignation}
                      className="rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700"
                    >
                      {editingDesignationIndex !== null ? 'UPDATE' : 'ADD'}
                    </button>
                  </div>

                  <div className="mt-3 space-y-2">
                    {(formData.designationDetails || []).map((item, index) => (
                      <div
                        key={`${item.designation}-${index}`}
                        className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2 text-sm"
                      >
                        <span>
                          {item.designation} - {item.ratePerHead}
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditDesignation(index)}
                            className="text-blue-600 hover:text-blue-700"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeDesignation(index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Remark
                    </label>
                    <textarea
                      rows={3}
                      value={formData.remark}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, remark: e.target.value }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Address
                    </label>
                    <textarea
                      rows={3}
                      value={formData.address}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, address: e.target.value }))
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="rounded-md border border-gray-300 px-4 py-2 text-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {isSubmitting ? 'Saving...' : selectedRecord ? 'Update' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

        {showDeleteConfirm && selectedRecord && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-lg bg-white p-6">
              <h3 className="text-lg font-semibold text-gray-900">
                Delete GST Billing Client Company
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Are you sure you want to delete this record?
              </p>
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="rounded-md border border-gray-300 px-4 py-2 text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
