/* eslint-disable import/no-extraneous-dependencies */
import { ArrowLeft, Download, FileSpreadsheet, User, Phone, MapPin, Briefcase, CalendarCheck } from 'lucide-react';
import React from 'react';

import type { Biodata } from '../types/biodata';
import { useAuth } from '@/context/auth-context';

interface BiodataViewProps {
  biodata: Biodata;
  onEdit: (biodata: Biodata) => void;
  onBack: () => void;
  onDownloadPdf: (biodata: Biodata) => void;
  onDownloadAadharPdf: (biodata: Biodata) => void;
  isDownloadingPdf?: boolean;
  isDownloadingAadharPdf?: boolean;
}

export default function BiodataView({
  biodata,
  onBack,
  onDownloadPdf,
  onDownloadAadharPdf,
  isDownloadingPdf = false,
  isDownloadingAadharPdf = false,
}: BiodataViewProps) {
  const { user } = useAuth();
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB');
  };

  return (
    <div className="mx-auto max-w-4xl rounded-lg bg-white p-6 shadow-lg">
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center text-gray-600 hover:text-gray-800"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to List
        </button>
        <div className="space-x-2 hidden md:flex">
          <button
            onClick={() => onDownloadPdf(biodata)}
            disabled={isDownloadingPdf}
            className="flex items-center rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
          >
            {isDownloadingPdf ? (
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-white"></div>
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            {isDownloadingPdf ? 'Downloading...' : 'Download PDF'}
          </button>
          <button
            onClick={() => onDownloadAadharPdf(biodata)}
            disabled={isDownloadingAadharPdf}
            className="flex items-center rounded-md bg-purple-600 px-4 py-2 text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
          >
            {isDownloadingAadharPdf ? (
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-white"></div>
            ) : (
              <FileSpreadsheet className="mr-2 h-4 w-4" />
            )}
            {isDownloadingAadharPdf ? 'Downloading...' : 'Download Aadhar PDF'}
          </button>
        </div>
      </div>

      <div className="mb-6 flex items-center space-x-4">
        <div className="flex-shrink-0">
          {biodata.photo ? (
            <img
              className="h-20 w-20 rounded-full object-cover"
              src={biodata.photo}
              alt={biodata.name}
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gray-300">
              <span className="text-2xl font-medium text-gray-600">
                {biodata.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{biodata.name}</h1>
          <p className="text-gray-600">Employee ID: {biodata.employeeId || 'Not assigned'}</p>
          <p className="text-sm text-gray-500">
            Created: {formatDate(biodata.createdAt)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Personal Information */}
        <div className="rounded-lg border border-gray-200 p-6">
          <h3 className="mb-4 flex items-center text-lg font-semibold text-gray-900">
            <User className="mr-2 h-5 w-5" />
            Personal Information
          </h3>
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-500">Father's Name:</span>
              <p className="text-gray-900">{biodata.fathersName}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Mother's Name:</span>
              <p className="text-gray-900">{biodata.mothersName}</p>
            </div>
            {biodata.nomineeRelation && (
              <div>
                <span className="text-sm font-medium text-gray-500">Nominee Relation:</span>
                <p className="text-gray-900">{biodata.nomineeRelation}</p>
              </div>
            )}
            <div>
              <span className="text-sm font-medium text-gray-500">Date of Birth:</span>
              <p className="text-gray-900">{formatDate(biodata.dateOfBirth)}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Height:</span>
              <p className="text-gray-900">{biodata.height}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Weight:</span>
              <p className="text-gray-900">{biodata.weight}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Education:</span>
              <p className="text-gray-900">{biodata.education}</p>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="rounded-lg border border-gray-200 p-6">
          <h3 className="mb-4 flex items-center text-lg font-semibold text-gray-900">
            <Phone className="mr-2 h-5 w-5" />
            Contact Information
          </h3>
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-500">Mobile Number:</span>
              <p className="text-gray-900">{biodata.mobileNumber}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Aadhar Number:</span>
              <p className="text-gray-900">{biodata.aadharNumber}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Reference Person:</span>
              <p className="text-gray-900">{biodata.referencePersonName}</p>
            </div>
            {biodata.gramSarpanchName && (
              <div>
                <span className="text-sm font-medium text-gray-500">Gram Sarpanch Name:</span>
                <p className="text-gray-900">{biodata.gramSarpanchName}</p>
              </div>
            )}
            {biodata.gramSarpanchPhone && (
              <div>
                <span className="text-sm font-medium text-gray-500">Gram Sarpanch Phone:</span>
                <p className="text-gray-900">{biodata.gramSarpanchPhone}</p>
              </div>
            )}
          </div>
        </div>

        {/* Address Information */}
        <div className="rounded-lg border border-gray-200 p-6">
          <h3 className="mb-4 flex items-center text-lg font-semibold text-gray-900">
            <MapPin className="mr-2 h-5 w-5" />
            Address Information
          </h3>
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-500">Permanent Address:</span>
              <p className="text-gray-900">{biodata.permanentAddress}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Local Address:</span>
              <p className="text-gray-900">{biodata.localAddress}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Area:</span>
              <p className="text-gray-900">{biodata.area || "-"}</p>
            </div>
          </div>
        </div>

        {/* Employment Information */}
        <div className="rounded-lg border border-gray-200 p-6">
          <h3 className="mb-4 flex items-center text-lg font-semibold text-gray-900">
            <Briefcase className="mr-2 h-5 w-5" />
            Employment Information
          </h3>
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-500">Post:</span>
              <p className="text-gray-900">{biodata.post}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Unit Deployed At:</span>
              <p className="text-gray-900">{biodata.unitDeployedAt}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Deployed Date:</span>
              <p className="text-gray-900">{formatDate(biodata.deployedDate)}</p>
            </div>
          </div>
        </div>

        {user?.role?.id === "1" && (
          <div className="rounded-lg border border-gray-200 p-6">
            <h3 className="mb-4 flex items-center text-lg font-semibold text-gray-900">
              <CalendarCheck className="mr-2 h-5 w-5" />
              PF ESIC Information
            </h3>
            <div className="space-y-3">
              <div>
                <span className="text-sm font-medium text-gray-500">UAN:</span>
                <p className="text-gray-900">{biodata.uan || "Not specified"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">PF:</span>
                <p className="text-gray-900">{biodata.pf || "Not specified"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">ESIC:</span>
                <p className="text-gray-900">{biodata.esic || "Not specified"}</p>
              </div>
            </div>
          </div>
        )}

        {user?.role?.id === "1" && (
          <div className="rounded-lg border border-gray-200 p-6">
            <h3 className="mb-4 flex items-center text-lg font-semibold text-gray-900">
              <CalendarCheck className="mr-2 h-5 w-5" />
              Banking Details
            </h3>
            <div className="space-y-3">
              <div>
                <span className="text-sm font-medium text-gray-500">Bank Name:</span>
                <p className="text-gray-900">{biodata.bankName || "Not specified"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Account Number:</span>
                <p className="text-gray-900">{biodata.accountNo || "Not specified"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">IFSC Code:</span>
                <p className="text-gray-900">{biodata.ifscCode || "Not specified"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Bank Address:</span>
                <p className="text-gray-900">{biodata.bankAddress || "Not specified"}</p>
              </div>
            </div>
          </div>
        )}

        {/* Document Images */}
        {(biodata.photo || biodata.aadharCardFront || biodata.aadharCardBack || biodata.bankingDetails) && (
          <div className="rounded-lg border border-gray-200 p-6 lg:col-span-2">
            <h3 className="mb-4 text-lg font-semibold text-gray-900">Documents</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {biodata.photo && (
                <div>
                  <h4 className="mb-2 text-sm font-medium text-gray-700">Photo</h4>
                  <img
                    src={biodata.photo}
                    alt="Photo"
                    className="h-32 w-full rounded-lg object-cover"
                  />
                </div>
              )}
              {biodata.aadharCardFront && (
                <div>
                  <h4 className="mb-2 text-sm font-medium text-gray-700">Aadhar Card Front</h4>
                  <img
                    src={biodata.aadharCardFront}
                    alt="Aadhar Card Front"
                    className="h-32 w-full rounded-lg object-cover"
                  />
                </div>
              )}
              {biodata.aadharCardBack && (
                <div>
                  <h4 className="mb-2 text-sm font-medium text-gray-700">Aadhar Card Back</h4>
                  <img
                    src={biodata.aadharCardBack}
                    alt="Aadhar Card Back"
                    className="h-32 w-full rounded-lg object-cover"
                  />
                </div>
              )}
              {biodata.bankingDetails && (
                <div>
                  <h4 className="mb-2 text-sm font-medium text-gray-700">Banking Details</h4>
                  <img
                    src={biodata.bankingDetails}
                    alt="Banking Details"
                    className="h-32 w-full rounded-lg object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
