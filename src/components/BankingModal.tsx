/* eslint-disable import/no-extraneous-dependencies */
import { yupResolver } from '@hookform/resolvers/yup';
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { X } from 'lucide-react';

interface BankingData {
  bankName?: string;
  accountNo?: string;
  accountHolderName?: string;
  method?: "DCR" | "NEFT";
  ifscCode?: string;
  bankAddress?: string;
}

interface BankingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: BankingData) => Promise<void>;
  initialData?: BankingData;
  title: string;
  isLoading?: boolean;
}

const schema = yup.object().shape({
  bankName: yup.string().optional(),
  accountNo: yup.string().optional(),
  accountHolderName: yup.string().optional(),
  method: yup
    .mixed<"DCR" | "NEFT">()
    .oneOf(["DCR", "NEFT"])
    .optional(),
  ifscCode: yup.string().optional(),
  bankAddress: yup.string().optional(),
});

export default function BankingModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  title,
  isLoading = false,
}: BankingModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<BankingData>({
    resolver: yupResolver(schema) as any,
    defaultValues: {
      bankName: '',
      accountNo: '',
      accountHolderName: '',
      method: undefined,
      ifscCode: '',
      bankAddress: '',
    },
  });

  // Reset form when modal opens with initial data
  useEffect(() => {
    if (isOpen && initialData) {
      reset({
        bankName: initialData.bankName || '',
        accountNo: initialData.accountNo || '',
        accountHolderName: initialData.accountHolderName || '',
        method: initialData.method || undefined,
        ifscCode: initialData.ifscCode || '',
        bankAddress: initialData.bankAddress || '',
      });
    } else if (isOpen) {
      reset({
        bankName: '',
        accountNo: '',
        accountHolderName: '',
        method: undefined,
        ifscCode: '',
        bankAddress: '',
      });
    }
  }, [isOpen, initialData, reset]);

  const handleFormSubmit = async (data: BankingData) => {
    try {
      setIsSubmitting(true);
      await onSubmit(data);
      onClose();
    } catch (error) {
      console.error('Error submitting banking data:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
          onClick={onClose}
        ></div>
        <div className="inline-block transform overflow-hidden rounded-lg bg-white text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:align-middle">
          <div className="bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">{title}</h3>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
                disabled={isSubmitting || isLoading}
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Bank Name
                </label>
                <input
                  {...register('bankName')}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter bank name"
                  disabled={isSubmitting || isLoading}
                />
                {errors.bankName && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.bankName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Account Number
                </label>
                <input
                  {...register('accountNo')}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter account number"
                  disabled={isSubmitting || isLoading}
                />
                {errors.accountNo && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.accountNo.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Account Holder Name
                </label>
                <input
                  {...register('accountHolderName')}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter account holder name"
                  disabled={isSubmitting || isLoading}
                />
                {errors.accountHolderName && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.accountHolderName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Method
                </label>
                <select
                  {...register('method')}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={isSubmitting || isLoading}
                >
                  <option value="">Select method</option>
                  <option value="DCR">DCR</option>
                  <option value="NEFT">NEFT</option>
                </select>
                {errors.method && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.method.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  IFSC Code
                </label>
                <input
                  {...register('ifscCode')}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter IFSC code"
                  disabled={isSubmitting || isLoading}
                />
                {errors.ifscCode && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.ifscCode.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Bank Address
                </label>
                <textarea
                  {...register('bankAddress')}
                  rows={3}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter bank address"
                  disabled={isSubmitting || isLoading}
                />
                {errors.bankAddress && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.bankAddress.message}
                  </p>
                )}
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  disabled={isSubmitting || isLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
                  disabled={isSubmitting || isLoading}
                >
                  {isSubmitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
