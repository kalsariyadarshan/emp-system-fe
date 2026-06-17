/* eslint-disable import/no-extraneous-dependencies */
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  Shield,
  Calendar,
  MapPin,
  Phone,
  User,
  CalendarCheck,
} from "lucide-react";
import React from "react";

import type { Gunman } from "../types/gunman";
import { useAuth } from "@/context/auth-context";

interface GunmanViewProps {
  gunman: Gunman;
  onEdit: (gunman: Gunman) => void;
  onBack: () => void;
  onDownloadPdf: (gunman: Gunman) => void;
  onDownloadAadharPdf: (gunman: Gunman) => void;
  isDownloadingPdf?: boolean;
  isDownloadingAadharPdf?: boolean;
}

export default function GunmanView({
  gunman,
  onBack,
  onDownloadPdf,
  onDownloadAadharPdf,
  isDownloadingPdf = false,
  isDownloadingAadharPdf = false,
}: GunmanViewProps) {
  const { user } = useAuth();
  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString("en-GB");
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
        <div className="hidden space-x-2 md:flex">
          <button
            onClick={() => onDownloadPdf(gunman)}
            disabled={isDownloadingPdf}
            className="flex items-center rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
          >
            {isDownloadingPdf ? (
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-white"></div>
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            {isDownloadingPdf ? "Downloading..." : "Download PDF"}
          </button>
          <button
            onClick={() => onDownloadAadharPdf(gunman)}
            disabled={isDownloadingAadharPdf}
            className="flex items-center rounded-md bg-purple-600 px-4 py-2 text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
          >
            {isDownloadingAadharPdf ? (
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-b-2 border-white"></div>
            ) : (
              <FileSpreadsheet className="mr-2 h-4 w-4" />
            )}
            {isDownloadingAadharPdf ? "Downloading..." : "Download Aadhar PDF"}
          </button>
        </div>
      </div>

      <div className="mb-6 flex items-center space-x-4">
        <div className="flex-shrink-0">
          {gunman.photo ? (
            <img
              className="h-20 w-20 rounded-full object-cover"
              src={gunman.photo}
              alt={gunman.name}
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gray-300">
              <span className="text-2xl font-medium text-gray-600">
                {gunman.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{gunman.name}</h1>
          <p className="text-gray-600">
            Employee ID: {gunman.employeeId || "Not assigned"}
          </p>
          <p className="text-sm text-gray-500">
            Created: {formatDate(gunman.createdAt)}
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
              <span className="text-sm font-medium text-gray-500">
                Father's Name:
              </span>
              <p className="text-gray-900">{gunman.fathersName}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">
                Mother's Name:
              </span>
              <p className="text-gray-900">{gunman.mothersName}</p>
            </div>
            {gunman.nomineeRelation && (
              <div>
                <span className="text-sm font-medium text-gray-500">
                  Nominee Relation:
                </span>
                <p className="text-gray-900">{gunman.nomineeRelation}</p>
              </div>
            )}
            <div>
              <span className="text-sm font-medium text-gray-500">
                Date of Birth:
              </span>
              <p className="text-gray-900">{formatDate(gunman.dateOfBirth)}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Height:</span>
              <p className="text-gray-900">{gunman.height}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">Weight:</span>
              <p className="text-gray-900">{gunman.weight}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">
                Education:
              </span>
              <p className="text-gray-900">{gunman.education}</p>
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
              <span className="text-sm font-medium text-gray-500">
                Mobile Number:
              </span>
              <p className="text-gray-900">{gunman.mobileNumber}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">
                Aadhar Number:
              </span>
              <p className="text-gray-900">{gunman.aadharNumber}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">
                Reference Person:
              </span>
              <p className="text-gray-900">{gunman.referencePersonName}</p>
            </div>
            {gunman.gramSarpanchName && (
              <div>
                <span className="text-sm font-medium text-gray-500">
                  Gram Sarpanch Name:
                </span>
                <p className="text-gray-900">{gunman.gramSarpanchName}</p>
              </div>
            )}
            {gunman.gramSarpanchPhone && (
              <div>
                <span className="text-sm font-medium text-gray-500">
                  Gram Sarpanch Phone:
                </span>
                <p className="text-gray-900">{gunman.gramSarpanchPhone}</p>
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
              <span className="text-sm font-medium text-gray-500">
                Permanent Address:
              </span>
              <p className="text-gray-900">{gunman.permanentAddress}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">
                Local Address:
              </span>
              <p className="text-gray-900">{gunman.localAddress}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">
                Area:
              </span>
              <p className="text-gray-900">{gunman.area || "-"}</p>
            </div>
          </div>
        </div>

        {/* Gun License Information */}
        <div className="rounded-lg border border-gray-200 p-6">
          <h3 className="mb-4 flex items-center text-lg font-semibold text-gray-900">
            <Shield className="mr-2 h-5 w-5" />
            Gun License Information
          </h3>
          <div className="space-y-3">
            {gunman.gunLicenseNo ? (
              <>
                <div>
                  <span className="text-sm font-medium text-gray-500">
                    Gun License No:
                  </span>
                  <p className="text-gray-900">{gunman.gunLicenseNo}</p>
                </div>
                {gunman.dateOfIssue && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">
                      Date of Issue:
                    </span>
                    <p className="text-gray-900">
                      {formatDate(gunman.dateOfIssue)}
                    </p>
                  </div>
                )}
                {gunman.armDescriptions && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">
                      Arm Descriptions:
                    </span>
                    <p className="text-gray-900">{gunman.armDescriptions}</p>
                  </div>
                )}
                {gunman.areaOfValidityOfLicense && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">
                      Area of Validity:
                    </span>
                    <p className="text-gray-900">
                      {gunman.areaOfValidityOfLicense}
                    </p>
                  </div>
                )}
                {gunman.licenseIssuingAuthority && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">
                      Issuing Authority:
                    </span>
                    <p className="text-gray-900">
                      {gunman.licenseIssuingAuthority}
                    </p>
                  </div>
                )}
                {gunman.licenseValidUpto && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">
                      Valid Upto:
                    </span>
                    <p className="text-gray-900">
                      {formatDate(gunman.licenseValidUpto)}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <p className="italic text-gray-500">
                No gun license information available
              </p>
            )}
          </div>
        </div>

        {/* Employment Information */}
        <div className="rounded-lg border border-gray-200 p-6">
          <h3 className="mb-4 flex items-center text-lg font-semibold text-gray-900">
            <Calendar className="mr-2 h-5 w-5" />
            Employment Information
          </h3>
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-500">Post:</span>
              <p className="text-gray-900">{gunman.post}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">
                Unit Deployed At:
              </span>
              <p className="text-gray-900">{gunman.unitDeployedAt}</p>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-500">
                Deployed Date:
              </span>
              <p className="text-gray-900">{formatDate(gunman.deployedDate)}</p>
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
                <p className="text-gray-900">{gunman.uan || "Not specified"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">PF:</span>
                <p className="text-gray-900">{gunman.pf || "Not specified"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">ESIC:</span>
                <p className="text-gray-900">{gunman.esic || "Not specified"}</p>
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
                <p className="text-gray-900">{gunman.bankName || "Not specified"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Account Number:</span>
                <p className="text-gray-900">{gunman.accountNo || "Not specified"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">IFSC Code:</span>
                <p className="text-gray-900">{gunman.ifscCode || "Not specified"}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-500">Bank Address:</span>
                <p className="text-gray-900">{gunman.bankAddress || "Not specified"}</p>
              </div>
            </div>
          </div>
        )}

        {/* Document Images */}
        <div className="rounded-lg border border-gray-200 p-6 lg:col-span-2">
          <h3 className="mb-4 text-lg font-semibold text-gray-900">
            Documents
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {gunman.photo && (
              <div>
                <h4 className="mb-2 text-sm font-medium text-gray-700">
                  Photo
                </h4>
                <img
                  src={gunman.photo}
                  alt="Photo"
                  className="h-32 w-full rounded-lg object-cover"
                />
              </div>
            )}
            {gunman.aadharCardFront && (
              <div>
                <h4 className="mb-2 text-sm font-medium text-gray-700">
                  Aadhar Card Front
                </h4>
                <img
                  src={gunman.aadharCardFront}
                  alt="Aadhar Card Front"
                  className="h-32 w-full rounded-lg object-cover"
                />
              </div>
            )}
            {gunman.aadharCardBack && (
              <div>
                <h4 className="mb-2 text-sm font-medium text-gray-700">
                  Aadhar Card Back
                </h4>
                <img
                  src={gunman.aadharCardBack}
                  alt="Aadhar Card Back"
                  className="h-32 w-full rounded-lg object-cover"
                />
              </div>
            )}
            {gunman.bankingDetails && (
              <div>
                <h4 className="mb-2 text-sm font-medium text-gray-700">
                  Banking Details
                </h4>
                <img
                  src={gunman.bankingDetails}
                  alt="Banking Details"
                  className="h-32 w-full rounded-lg object-cover"
                />
              </div>
            )}
            {gunman.gunmanLicense && (
              <div>
                <h4 className="mb-2 text-sm font-medium text-gray-700">
                  Gunman License
                </h4>
                <img
                  src={gunman.gunmanLicense}
                  alt="Gunman License"
                  className="h-32 w-full rounded-lg object-cover"
                />
              </div>
            )}
            {gunman.renewalDate && (
              <div>
                <h4 className="mb-2 text-sm font-medium text-gray-700">
                  Renewal Date Document
                </h4>
                <img
                  src={gunman.renewalDate}
                  alt="Renewal Date Document"
                  className="h-32 w-full rounded-lg object-cover"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
