import { yupResolver } from '@hookform/resolvers/yup';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';

import { ProtectedRoute } from '../components/AuthGuard';
import Header from '../components/Header';
import { useAuth } from '../context/auth-context';
import type { Company, CreateCompanyDto } from '../types/company';
import { companyApi } from '../utils/company-api';

const schema = yup.object({
  name: yup.string().required('Company name is required'),
  address: yup.string().required('Address is required'),
  phone1: yup.string().required('Primary phone is required'),
  phone2: yup.string().optional(),
  website: yup.string().url('Must be a valid URL').optional(),
  email: yup.string().email('Must be a valid email').optional(),
  companyAccountNumber: yup.string().optional(),
  bankName: yup.string().optional(),
  ifscCode: yup.string().optional(),
  bankBranch: yup.string().optional(),
  panNo: yup.string().optional(),
  gstNo: yup.string().optional(),
  subtitle: yup.string().optional(),
  pfCode: yup.string().optional(),
  esicCode: yup.string().optional(),
  logo: yup.string().optional(),
  areaList: yup.array().of(yup.string()).optional(),
}) as yup.ObjectSchema<CreateCompanyDto>;

export default function CompanyPage() {
  const { user, isAuthenticated } = useAuth();
  const [company, setCompany] = useState<Company | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [areaList, setAreaList] = useState<string[]>([]);
  const [newArea, setNewArea] = useState<string>('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm<CreateCompanyDto>({
    resolver: yupResolver(schema),
  });

  // Check if user is admin
  const isAdmin = user?.role?.id === '1';

  const fetchCompany = async () => {
    try {
      setIsLoading(true);
      const companyData = await companyApi.get();
      setCompany(companyData);

      if (companyData) {
        // Populate form with existing data
        setValue('name', companyData.name);
        setValue('address', companyData.address);
        setValue('phone1', companyData.phone1);
        setValue('phone2', companyData.phone2 || '');
        setValue('website', companyData.website || '');
        setValue('email', companyData.email || '');
        setValue('companyAccountNumber', companyData.companyAccountNumber || '');
        setValue('bankName', companyData.bankName || '');
        setValue('ifscCode', companyData.ifscCode || '');
        setValue('bankBranch', companyData.bankBranch || '');
        setValue('panNo', companyData.panNo || '');
        setValue('gstNo', companyData.gstNo || '');
        setValue('subtitle', companyData.subtitle || '');
        setValue('pfCode', companyData.pfCode || '');
        setValue('esicCode', companyData.esicCode || '');
        setValue('logo', companyData.logo || '');
        setLogoPreview(companyData.logo || null);
        setAreaList(companyData.areaList || []);
      }
    } catch (err) {
      console.error('Error fetching company data:', err);
      setErrorMessage('Failed to load company information');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      fetchCompany();
    }
  }, [isAuthenticated, isAdmin]);

  const onSubmit = async (data: CreateCompanyDto) => {
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      setSuccess(null);

      // Clean up empty strings and preserve existing logo if no new one uploaded
      const cleanData = {
        ...data,
        phone2: data.phone2 || undefined,
        website: data.website || undefined,
        email: data.email || undefined,
        companyAccountNumber: data.companyAccountNumber || undefined,
        logo: data.logo || company?.logo || undefined,
        areaList: areaList.length > 0 ? areaList : undefined,
      };

      if (company) {
        // Update existing company
        const updatedCompany = await companyApi.update(cleanData);
        setCompany(updatedCompany);
        setSuccess('Company information updated successfully!');
      } else {
        // Create new company
        const newCompany = await companyApi.create(cleanData);
        setCompany(newCompany);
        setSuccess('Company information created successfully!');
      }
    } catch (err: any) {
      console.error('Error saving company data:', err);
      setErrorMessage(
        err.response?.data?.message || 'Failed to save company information'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please select a valid image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Image size should be less than 5MB');
      return;
    }

    try {
      setIsUploadingLogo(true);
      setErrorMessage(null);

      // Use the company API to upload logo
      const result: any = await companyApi.uploadLogo(file);

      if (result.secure_url) {
        setValue('logo', result.secure_url);
        setLogoPreview(result.secure_url);
        setSuccess('Logo uploaded successfully!');
      } else {
        throw new Error('No URL returned from upload');
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || err.message || 'Failed to upload logo. Please try again.');
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleAddArea = () => {
    if (newArea.trim() && !areaList.includes(newArea.trim())) {
      setAreaList([...areaList, newArea.trim()]);
      setNewArea('');
    }
  };

  const handleRemoveArea = (areaToRemove: string) => {
    setAreaList(areaList.filter(area => area !== areaToRemove));
  };

  const handleDelete = async () => {
    if (!company) return;
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!company) return;
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      await companyApi.delete();
      setCompany(null);
      reset();
      setLogoPreview(null);
      setAreaList([]);
      setSuccess('Company information deleted successfully!');
      setShowDeleteConfirm(false);
    } catch (err: any) {
      console.error('Error deleting company data:', err);
      setErrorMessage(
        err.response?.data?.message || 'Failed to delete company information'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackupAllData = async () => {
    try {
      setIsBackingUp(true);
      setErrorMessage(null);
      setSuccess(null);
      const { blob, fileName } = await companyApi.downloadFullDatabaseBackup();

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setSuccess('Full database backup downloaded successfully.');
    } catch (err: any) {
      console.error('Error creating full database backup:', err);
      setErrorMessage(err?.response?.data?.message || 'Failed to download full database backup.');
    } finally {
      setIsBackingUp(false);
    }
  };

  // Show access denied for non-admin users
  if (isAuthenticated && !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-md">
          <div className="mb-4 text-6xl text-red-500">🚫</div>
          <h1 className="mb-2 text-2xl font-bold text-gray-900">
            Access Denied
          </h1>
          <p className="text-gray-600">
            You don&apos;t have permission to access this page. Only
            administrators can manage company information.
          </p>
        </div>
      </div>
    );
  }

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading company information...</p>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <Header currentPage="company" />
        <div className="mx-auto max-w-4xl px-0 py-8 sm:px-6 lg:px-8">
          <div className="rounded-lg bg-white shadow-md">
            <div className="border-b border-gray-200 px-6 py-4">
              <h1 className="text-2xl font-bold text-gray-900">
                Company Information
              </h1>
              <p className="mt-1 text-gray-600">
                Manage company details that will appear on biodata PDFs
              </p>
            </div>

            <div className="p-3 sm:p-6">
              {errorMessage && (
                <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-red-700">
                  {errorMessage}
                </div>
              )}

              {success && (
                <div className="mb-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-green-700">
                  {success}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Company Name *
                    </label>
                    <input
                      {...register('name')}
                      type="text"
                      className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., M/s- INDUSTRIAL SECURITY BUREAU-1"
                    />
                    {errors.name && (
                      <p className="mt-1 text-sm text-red-600">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Address *
                    </label>
                    <textarea
                      {...register('address')}
                      rows={3}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., 15-17, 2nd Floor, Kunti Shopping Center, Deepa Complex, Adajan Road, SURAT-395009"
                    />
                    {errors.address && (
                      <p className="mt-1 text-sm text-red-600">
                        {errors.address.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Primary Phone *
                    </label>
                    <input
                      {...register('phone1')}
                      type="tel"
                      className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., 0261-2784353"
                    />
                    {errors.phone1 && (
                      <p className="mt-1 text-sm text-red-600">
                        {errors.phone1.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Secondary Phone
                    </label>
                    <input
                      {...register('phone2')}
                      type="tel"
                      className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., 2782215"
                    />
                    {errors.phone2 && (
                      <p className="mt-1 text-sm text-red-600">
                        {errors.phone2.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Website
                    </label>
                    <input
                      {...register('website')}
                      type="url"
                      className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., www.isbsecurity.com"
                    />
                    {errors.website && (
                      <p className="mt-1 text-sm text-red-600">
                        {errors.website.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Email
                    </label>
                    <input
                      {...register('email')}
                      type="email"
                      className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., isbsurat@gmail.com"
                    />
                    {errors.email && (
                      <p className="mt-1 text-sm text-red-600">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Company Logo
                    </label>

                    {/* Logo Preview */}
                    {logoPreview && (
                      <div className="mb-4">
                        <img
                          src={logoPreview}
                          alt="Company Logo Preview"
                          className="h-24 w-24 rounded-lg border border-gray-300 object-cover"
                        />
                      </div>
                    )}

                    {/* File Upload */}
                    <div className="mb-4">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        disabled={isUploadingLogo}
                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50"
                      />
                      {isUploadingLogo && (
                        <p className="mt-2 text-sm text-blue-600">Uploading logo...</p>
                      )}
                    </div>

                    <p className="mt-2 text-xs text-gray-500">
                      Upload an image file for your company logo. Maximum file size: 5MB
                    </p>
                  </div>

                  <div className="md:col-span-2 mt-6">
                    <h3 className="text-lg font-semibold text-gray-900 border-b pb-2 mb-4">
                      Billing Information
                    </h3>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Bank Name
                        </label>
                        <input
                          {...register('bankName')}
                          type="text"
                          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g., STATE BANK OF INDIA"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Account Number
                        </label>
                        <input
                          {...register('companyAccountNumber')}
                          type="text"
                          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g., 1234567890123456"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          IFSC Code
                        </label>
                        <input
                          {...register('ifscCode')}
                          type="text"
                          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g., SBIN0001091"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Bank Branch
                        </label>
                        <input
                          {...register('bankBranch')}
                          type="text"
                          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g., KALAWAD ROAD, RAJKOT."
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          PAN No.
                        </label>
                        <input
                          {...register('panNo')}
                          type="text"
                          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g., AAIFI03310"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          GST No.
                        </label>
                        <input
                          {...register('gstNo')}
                          type="text"
                          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g., 24AAACC1234A1Z1"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Billing Subtitle
                        </label>
                        <input
                          {...register('subtitle')}
                          type="text"
                          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g., INDUSTRIAL SECURITY, FIRE-FIGHTING & VIGILANCE"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          PF Code No.
                        </label>
                        <input
                          {...register('pfCode')}
                          type="text"
                          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g., SRSRT1966639000"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          ESIC Code No.
                        </label>
                        <input
                          {...register('esicCode')}
                          type="text"
                          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="e.g., 390056603000999"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Service Areas
                    </label>

                    {/* Add new area input */}
                    <div className="mb-4 flex gap-2">
                      <input
                        type="text"
                        value={newArea}
                        onChange={(e) => setNewArea(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleAddArea()}
                        className="flex-1 rounded-md border border-gray-300 px-3 py-2 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter area name (e.g., Central Area, North Zone)"
                      />
                      <button
                        type="button"
                        onClick={handleAddArea}
                        className="rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                      >
                        Add
                      </button>
                    </div>

                    {/* Areas list */}
                    {areaList.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm text-gray-600">Current Areas:</p>
                        <div className="flex flex-wrap gap-2">
                          {areaList.map((area, index) => (
                            <div
                              key={index}
                              className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm"
                            >
                              <span className="text-blue-800">{area}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveArea(area)}
                                className="flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 focus:outline-none focus:ring-1 focus:ring-red-500"
                                title="Remove area"
                              >
                                <svg
                                  className="h-3 w-3"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                  />
                                </svg>
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <p className="mt-2 text-xs text-gray-500">
                      Add the service areas where your company operates. These will appear on biodata PDFs.
                    </p>
                  </div>
                </div>

                <div className="flex justify-end border-t border-gray-200 pt-6">
                  <div className="flex md:flex-row flex-col gap-4">
                    <div>
                      {company && (
                        <button
                          type="button"
                          onClick={handleDelete}
                          disabled={isSubmitting}
                          className="rounded-md bg-red-600 px-4 py-2 text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isSubmitting ? 'Deleting...' : 'Delete Company Info'}
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => window.history.back()}
                      className="rounded-md border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleBackupAllData}
                      disabled={isBackingUp || isSubmitting}
                      className="rounded-md bg-amber-600 px-6 py-2 text-white hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isBackingUp ? 'Preparing Backup...' : 'Backup All Data'}
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting || isBackingUp}
                      className="rounded-md bg-blue-600 px-6 py-2 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {(() => {
                        if (isSubmitting) return 'Saving...';
                        if (company) return 'Update Company Info';
                        return 'Create Company Info';
                      })()}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex min-h-screen items-center justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
              <div
                className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
                onClick={() => {
                  if (!isSubmitting) {
                    setShowDeleteConfirm(false);
                  }
                }}
              ></div>
              <div className="inline-block transform overflow-hidden rounded-lg bg-white text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:align-middle">
                <div className="bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
                  <h3 className="text-lg font-medium text-gray-900">Delete Company Information</h3>
                  <div className="mt-2">
                    <p className="text-sm text-gray-500">
                      Are you sure you want to delete the company information? This action cannot be undone.
                    </p>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                  <button
                    type="button"
                    onClick={confirmDelete}
                    disabled={isSubmitting}
                    className="inline-flex w-full justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-red-700 disabled:opacity-50 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    {isSubmitting ? 'Deleting...' : 'Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={isSubmitting}
                    className="mt-3 inline-flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50 sm:ml-3 sm:mt-0 sm:w-auto sm:text-sm"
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
}
