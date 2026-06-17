/* eslint-disable import/no-extraneous-dependencies */
import { yupResolver } from '@hookform/resolvers/yup';
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { X } from 'lucide-react';

interface PfEsicData {
  uan?: string;
  pf?: string;
  esic?: string;
}

interface PfEsicModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: PfEsicData) => Promise<void>;
  initialData?: PfEsicData;
  title: string;
  isLoading?: boolean;
}

const schema = yup.object().shape({
  uan: yup.string().optional(),
  pf: yup.string().optional(),
  esic: yup.string().optional(),
});

export default function PfEsicModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  title,
  isLoading = false,
}: PfEsicModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<PfEsicData>({
    resolver: yupResolver(schema) as any,
    defaultValues: {
      uan: '',
      pf: '',
      esic: '',
    },
  });

  // Reset form when modal opens with initial data
  useEffect(() => {
    if (isOpen && initialData) {
      reset({
        uan: initialData.uan || '',
        pf: initialData.pf || '',
        esic: initialData.esic || '',
      });
    } else if (isOpen) {
      reset({
        uan: '',
        pf: '',
        esic: '',
      });
    }
  }, [isOpen, initialData, reset]);

  const handleFormSubmit = async (data: PfEsicData) => {
    try {
      setIsSubmitting(true);
      await onSubmit(data);
      onClose();
    } catch (error) {
      console.error('Error submitting PF ESIC data:', error);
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
                  UAN (Universal Account Number)
                </label>
                <input
                  {...register('uan')}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter UAN"
                  disabled={isSubmitting || isLoading}
                />
                {errors.uan && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.uan.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  PF (Provident Fund)
                </label>
                <input
                  {...register('pf')}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter PF Number"
                  disabled={isSubmitting || isLoading}
                />
                {errors.pf && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.pf.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  ESIC (Employee State Insurance)
                </label>
                <input
                  {...register('esic')}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter ESIC Number"
                  disabled={isSubmitting || isLoading}
                />
                {errors.esic && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.esic.message}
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
