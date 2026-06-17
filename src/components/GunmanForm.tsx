/* eslint-disable import/no-extraneous-dependencies */
import { yupResolver } from "@hookform/resolvers/yup";
import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import * as yup from "yup";

import type { Gunman, CreateGunmanDto } from "../types/gunman";
import { gunmanApi } from "../utils/gunman-api";
import { companyApi } from "../utils/company-api";
import { useAuth } from "../context/auth-context";
import ImagePreview from "./ImagePreview";

interface GunmanFormProps {
  gunman?: Gunman;
  onSubmit: (data: CreateGunmanDto) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

const schema: yup.ObjectSchema<CreateGunmanDto> = yup.object({
  name: yup.string().required("Name is required"),
  fathersName: yup.string().required("Father's name is required"),
  mothersName: yup.string().required("Mother's name is required"),
  nomineeRelation: yup.string().optional(),
  dateOfBirth: yup.string().required("Date of birth is required"),
  permanentAddress: yup.string().required("Permanent address is required"),
  gunLicenseNo: yup.string().required("Gun license number is required"),
  dateOfIssue: yup.string().required("Date of issue is required"),
  armDescriptions: yup.string().required("Arm descriptions is required"),
  areaOfValidityOfLicense: yup
    .string()
    .required("Area of validity of license is required"),
  licenseIssuingAuthority: yup
    .string()
    .required("License issuing authority is required"),
  licenseValidUpto: yup.string().required("License valid upto is required"),
  localAddress: yup.string().required("Local address is required"),
  area: yup.string().required("Area is required"),
  height: yup.string().required("Height is required"),
  weight: yup.string().required("Weight is required"),
  education: yup.string().required("Education is required"),
  unitDeployedAt: yup.string().required("Unit deployed at is required"),
  deployedDate: yup.string().required("Deployed date is required"),
  post: yup.string().required("Post is required"),
  aadharNumber: yup
    .string()
    .required("Aadhar number is required")
    .matches(
      /^\d{4}-\d{4}-\d{4}$/,
      "Aadhar number must be in format XXXX-XXXX-XXXX"
    ),
  mobileNumber: yup
    .string()
    .required("Mobile number is required")
    .matches(/^\d{10}$/, "Mobile number must be 10 digits"),
  referencePersonName: yup
    .string()
    .required("Reference person name is required"),
  employeeId: yup.string().optional(),
  photo: yup.string().required("Photo is required"),
  aadharCardFront: yup.string().required("Aadhar card front is required"),
  aadharCardBack: yup.string().required("Aadhar card back is required"),
  gramSarpanchName: yup.string().optional(),
  gramSarpanchPhone: yup.string().optional(),
  bankingDetails: yup.string().required("Banking details is required"),
  gunmanLicense: yup.string().required("Gunman license is required"),
  renewalDate: yup.string().required("Renewal date document is required"),
  dateFromWhichDeployed: yup.string().optional(),
  uan: yup.string().optional(),
  pf: yup.string().optional(),
  esic: yup.string().optional(),
  bankName: yup.string().optional(),
  accountNo: yup.string().optional(),
  accountHolderName: yup.string().optional(),
  method: yup.mixed<"DCR" | "NEFT">().optional().oneOf(["DCR", "NEFT", undefined]),
  ifscCode: yup.string().optional(),
  bankAddress: yup.string().optional(),
});

const GunmanForm: React.FC<GunmanFormProps> = ({
  gunman,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role?.id === "1";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [areas, setAreas] = useState<string[]>([]);
  const [loadingAreas, setLoadingAreas] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    trigger,
  } = useForm<CreateGunmanDto>({
    resolver: yupResolver(schema),
    defaultValues: gunman
      ? {
          name: gunman.name,
          fathersName: gunman.fathersName,
          mothersName: gunman.mothersName,
          nomineeRelation: gunman.nomineeRelation,
          dateOfBirth: gunman.dateOfBirth
            ? new Date(gunman.dateOfBirth).toISOString().split("T")[0]
            : "",
          permanentAddress: gunman.permanentAddress,
          gunLicenseNo: gunman.gunLicenseNo,
          dateOfIssue: gunman.dateOfIssue
            ? new Date(gunman.dateOfIssue).toISOString().split("T")[0]
            : "",
          armDescriptions: gunman.armDescriptions,
          areaOfValidityOfLicense: gunman.areaOfValidityOfLicense,
          licenseIssuingAuthority: gunman.licenseIssuingAuthority,
          licenseValidUpto: gunman.licenseValidUpto
            ? new Date(gunman.licenseValidUpto).toISOString().split("T")[0]
            : "",
          localAddress: gunman.localAddress,
          area: gunman.area,
          height: gunman.height,
          weight: gunman.weight,
          education: gunman.education,
          unitDeployedAt: gunman.unitDeployedAt,
          deployedDate: gunman.deployedDate
            ? new Date(gunman.deployedDate).toISOString().split("T")[0]
            : "",
          post: gunman.post,
          aadharNumber: gunman.aadharNumber,
          mobileNumber: gunman.mobileNumber,
          referencePersonName: gunman.referencePersonName,
          employeeId: gunman.employeeId,
          photo: gunman.photo,
          aadharCardFront: gunman.aadharCardFront,
          aadharCardBack: gunman.aadharCardBack,
          gramSarpanchName: gunman.gramSarpanchName,
          gramSarpanchPhone: gunman.gramSarpanchPhone,
          bankingDetails: gunman.bankingDetails,
          gunmanLicense: gunman.gunmanLicense,
          renewalDate: gunman.renewalDate,
          dateFromWhichDeployed: gunman.dateFromWhichDeployed
            ? new Date(gunman.dateFromWhichDeployed).toISOString().split("T")[0]
            : "",
          uan: gunman.uan || "",
          pf: gunman.pf || "",
          esic: gunman.esic || "",
          bankName: gunman.bankName || "",
          accountNo: gunman.accountNo || "",
          ifscCode: gunman.ifscCode || "",
          bankAddress: gunman.bankAddress || "",
        }
      : {
          area: user?.area || "",
        },
  });

  // Helper function to get full image URL
  const getImageUrl = (imagePath: string | undefined) => {
    if (!imagePath) return "";

    // If it's already a full URL, return as is
    if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
      return imagePath;
    }

    // If it's a server path, construct the full URL
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
    return `${baseUrl}/api/v1/files/${imagePath}`;
  };

  // Helper function to format Aadhar number
  const formatAadharNumber = (value: string) => {
    // Remove all non-digits
    const digits = value.replace(/\D/g, "");
    // Limit to 12 digits
    const limitedDigits = digits.slice(0, 12);
    // Add dashes after every 4 digits
    return limitedDigits.replace(/(\d{4})(?=\d)/g, "$1-");
  };

  // Helper function to format phone number (10 digits only)
  const formatPhoneNumber = (value: string) => {
    // Remove all non-digits
    const digits = value.replace(/\D/g, "");
    // Limit to 10 digits
    return digits.slice(0, 10);
  };

  // Handle Aadhar number input
  const handleAadharNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatAadharNumber(e.target.value);
    setValue("aadharNumber", formatted);
  };

  // Handle mobile number input
  const handleMobileNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value);
    setValue("mobileNumber", formatted);
  };

  // Handle sarpanch phone input
  const handleSarpanchPhoneChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const formatted = formatPhoneNumber(e.target.value);
    setValue("gramSarpanchPhone", formatted);
  };

  // Fetch areas on component mount (only for admin)
  useEffect(() => {
    if (isAdmin) {
      const fetchAreas = async () => {
        try {
          setLoadingAreas(true);
          const areasList = await companyApi.getAreas();
          setAreas(areasList);
        } catch (error) {
          console.error("Failed to fetch areas:", error);
        } finally {
          setLoadingAreas(false);
        }
      };

      fetchAreas();
    } else if (!gunman && user?.area) {
      // For non-admin users creating new record, set area to user's area
      setValue("area", user.area);
    }
  }, [isAdmin, user?.area, setValue, gunman]);

  const handleFormSubmit = async (data: CreateGunmanDto) => {
    setIsSubmitting(true);
    try {
      // Normalize date fields to ISO 8601 and drop empty optional fields
      const toIsoOrUndefined = (value?: string) => {
        if (!value || value.trim() === "") return undefined;
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? value : d.toISOString();
      };

      const payload: any = {
        ...data,
        dateOfBirth: toIsoOrUndefined(data.dateOfBirth),
        dateOfIssue: toIsoOrUndefined(data.dateOfIssue),
        licenseValidUpto: toIsoOrUndefined(data.licenseValidUpto),
        deployedDate: toIsoOrUndefined(data.deployedDate),
        renewalDate: toIsoOrUndefined(data.renewalDate),
        dateFromWhichDeployed: toIsoOrUndefined(data.deployedDate),
      };

      // Remove keys that are optional but provided as empty strings
      Object.keys(payload).forEach((key) => {
        if (payload[key] === "") {
          delete payload[key];
        }
      });

      await onSubmit(payload);
    } catch (error) {
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        setUploading("photo");
        const result = await gunmanApi.uploadPhoto(file);
        setValue("photo", result.secure_url);
        await trigger("photo");
      } catch (error) {
        console.error("Failed to upload photo. Please try again.");
      } finally {
        setUploading(null);
      }
    }
  };

  const handleAadharFrontUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        setUploading("aadharFront");
        const result = await gunmanApi.uploadAadharFront(file);
        setValue("aadharCardFront", result.secure_url);
        await trigger("aadharCardFront");
      } catch (error) {
        console.error("Failed to upload Aadhar card front. Please try again.");
      } finally {
        setUploading(null);
      }
    }
  };

  const handleAadharBackUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        setUploading("aadharBack");
        const result = await gunmanApi.uploadAadharBack(file);
        setValue("aadharCardBack", result.secure_url);
        await trigger("aadharCardBack");
      } catch (error) {
        console.error("Failed to upload Aadhar card back. Please try again.");
      } finally {
        setUploading(null);
      }
    }
  };

  const handleBankingDetailsUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        setUploading("bankingDetails");
        const result = await gunmanApi.uploadBankingDetails(file);
        setValue("bankingDetails", result.secure_url);
        await trigger("bankingDetails");
      } catch (error) {
        console.error("Failed to upload banking details. Please try again.");
      } finally {
        setUploading(null);
      }
    }
  };

  const handleGunmanLicenseUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        setUploading("gunmanLicense");
        const result = await gunmanApi.uploadGunmanLicense(file);
        setValue("gunmanLicense", result.secure_url);
        await trigger("gunmanLicense");
      } catch (error) {
        console.error("Failed to upload gunman license. Please try again.");
      } finally {
        setUploading(null);
      }
    }
  };

  const handleRenewalDateUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        setUploading("renewalDate");
        const result = await gunmanApi.uploadRenewalDate(file);
        setValue("renewalDate", result.secure_url);
        await trigger("renewalDate");
      } catch (error) {
        console.error(
          "Failed to upload renewal date document. Please try again."
        );
      } finally {
        setUploading(null);
      }
    }
  };

  return (
    <div className="mx-auto max-w-4xl rounded-lg bg-white p-6 shadow-lg">
      <h2 className="mb-6 text-2xl font-bold text-gray-800">
        {gunman ? "Edit Gunman" : "Add New Gunman"}
      </h2>

      <form
        key={gunman?.id || "new"}
        onSubmit={handleSubmit(handleFormSubmit)}
        className="space-y-6"
      >
        <div className="space-y-4">
          <h3 className="border-b pb-2 text-lg font-semibold text-gray-700">
            Document Upload
          </h3>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Photo Upload */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Upload Photo
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={uploading === "photo"}
              />
              {watch("photo") && (
                <div className="mt-2">
                  <ImagePreview
                    src={getImageUrl(watch("photo"))}
                    alt="Photo Preview"
                    maxWidth="120px"
                    maxHeight="160px"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      window.open(getImageUrl(watch("photo")), "_blank")
                    }
                    className="mt-2 text-sm text-blue-600 underline hover:text-blue-800"
                  >
                    View Full Image
                  </button>
                </div>
              )}
              {errors.photo && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.photo.message}
                </p>
              )}
            </div>

            {/* Aadhar Card Front Upload */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Aadhar Card Front
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleAadharFrontUpload}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={uploading === "aadharFront"}
              />
              {watch("aadharCardFront") && (
                <div className="mt-2">
                  <ImagePreview
                    src={getImageUrl(watch("aadharCardFront"))}
                    alt="Aadhar Front Preview"
                    maxWidth="200px"
                    maxHeight="120px"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      window.open(
                        getImageUrl(watch("aadharCardFront")),
                        "_blank"
                      )
                    }
                    className="mt-2 text-sm text-blue-600 underline hover:text-blue-800"
                  >
                    View Full Image
                  </button>
                </div>
              )}
              {errors.aadharCardFront && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.aadharCardFront.message}
                </p>
              )}
            </div>

            {/* Aadhar Card Back Upload */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Aadhar Card Back
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleAadharBackUpload}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={uploading === "aadharBack"}
              />
              {watch("aadharCardBack") && (
                <div className="mt-2">
                  <ImagePreview
                    src={getImageUrl(watch("aadharCardBack"))}
                    alt="Aadhar Back Preview"
                    maxWidth="200px"
                    maxHeight="120px"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      window.open(
                        getImageUrl(watch("aadharCardBack")),
                        "_blank"
                      )
                    }
                    className="mt-2 text-sm text-blue-600 underline hover:text-blue-800"
                  >
                    View Full Image
                  </button>
                </div>
              )}
              {errors.aadharCardBack && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.aadharCardBack.message}
                </p>
              )}
            </div>

            {/* Banking Details Upload */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Banking Details (Passbook or cheque book)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleBankingDetailsUpload}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={uploading === "bankingDetails"}
              />
              {watch("bankingDetails") && (
                <div className="mt-2">
                  <ImagePreview
                    src={getImageUrl(watch("bankingDetails"))}
                    alt="Banking Details Preview"
                    maxWidth="200px"
                    maxHeight="120px"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      window.open(
                        getImageUrl(watch("bankingDetails")),
                        "_blank"
                      )
                    }
                    className="mt-2 text-sm text-blue-600 underline hover:text-blue-800"
                  >
                    View Full Image
                  </button>
                </div>
              )}
              {errors.bankingDetails && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.bankingDetails.message}
                </p>
              )}
            </div>

            {/* Gunman License Upload */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Gunman License
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleGunmanLicenseUpload}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={uploading === "gunmanLicense"}
              />
              {watch("gunmanLicense") && (
                <div className="mt-2">
                  <ImagePreview
                    src={getImageUrl(watch("gunmanLicense"))}
                    alt="Gunman License Preview"
                    maxWidth="200px"
                    maxHeight="120px"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      window.open(getImageUrl(watch("gunmanLicense")), "_blank")
                    }
                    className="mt-2 text-sm text-blue-600 underline hover:text-blue-800"
                  >
                    View Full Image
                  </button>
                </div>
              )}
              {errors.gunmanLicense && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.gunmanLicense.message}
                </p>
              )}
            </div>

            {/* Renewal Date Upload */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Renewal Date Document
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleRenewalDateUpload}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={uploading === "renewalDate"}
              />
              {watch("renewalDate") && (
                <div className="mt-2">
                  <ImagePreview
                    src={getImageUrl(watch("renewalDate"))}
                    alt="Renewal Date Preview"
                    maxWidth="200px"
                    maxHeight="120px"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      window.open(getImageUrl(watch("renewalDate")), "_blank")
                    }
                    className="mt-2 text-sm text-blue-600 underline hover:text-blue-800"
                  >
                    View Full Image
                  </button>
                </div>
              )}
              {errors.renewalDate && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.renewalDate.message}
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Personal Information */}
          <div className="space-y-4">
            <h3 className="border-b pb-2 text-lg font-semibold text-gray-700">
              Personal Information
            </h3>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Name *
              </label>
              <input
                {...register("name")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter full name"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Father&apos;s Name *
              </label>
              <input
                {...register("fathersName")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter father's name"
              />
              {errors.fathersName && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.fathersName.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Mother&apos;s Name *
              </label>
              <input
                {...register("mothersName")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter mother's name"
              />
              {errors.mothersName && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.mothersName.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Date of Birth *
              </label>
              <input
                {...register("dateOfBirth")}
                type="date"
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.dateOfBirth && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.dateOfBirth.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Height *
              </label>
              <input
                {...register("height")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., 5,8"
              />
              {errors.height && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.height.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Weight *
              </label>
              <input
                {...register("weight")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., 49Kg."
              />
              {errors.weight && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.weight.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Education *
              </label>
              <input
                {...register("education")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., 10thPassed"
              />
              {errors.education && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.education.message}
                </p>
              )}
            </div>
          </div>

          {/* Contact & Address Information */}
          <div className="space-y-4">
            <h3 className="border-b pb-2 text-lg font-semibold text-gray-700">
              Contact & Address
            </h3>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Permanent Address *
              </label>
              <textarea
                {...register("permanentAddress")}
                rows={3}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter permanent address"
              />
              {errors.permanentAddress && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.permanentAddress.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Local Address *
              </label>
              <textarea
                {...register("localAddress")}
                rows={3}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter local address"
              />
              {errors.localAddress && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.localAddress.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Aadhar Number *
              </label>
              <input
                {...register("aadharNumber")}
                onChange={handleAadharNumberChange}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="XXXX-XXXX-XXXX"
                maxLength={14}
                inputMode="numeric"
              />
              {errors.aadharNumber && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.aadharNumber.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Mobile Number *
              </label>
              <input
                {...register("mobileNumber")}
                onChange={handleMobileNumberChange}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="10 digit mobile number"
                maxLength={10}
                inputMode="numeric"
              />
              {errors.mobileNumber && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.mobileNumber.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Gun License Information */}
        <div className="space-y-4">
          <h3 className="border-b pb-2 text-lg font-semibold text-gray-700">
            Gun License Information
          </h3>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Gun License No *
              </label>
              <input
                {...register("gunLicenseNo")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter gun license number"
              />
              {errors.gunLicenseNo && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.gunLicenseNo.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Date of Issue *
              </label>
              <input
                {...register("dateOfIssue")}
                type="date"
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.dateOfIssue && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.dateOfIssue.message}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Arm Descriptions *
              </label>
              <textarea
                {...register("armDescriptions")}
                rows={2}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter arm descriptions"
              />
              {errors.armDescriptions && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.armDescriptions.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Area of Validity of License *
              </label>
              <input
                {...register("areaOfValidityOfLicense")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter area of validity"
              />
              {errors.areaOfValidityOfLicense && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.areaOfValidityOfLicense.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                License Issuing Authority *
              </label>
              <input
                {...register("licenseIssuingAuthority")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter issuing authority"
              />
              {errors.licenseIssuingAuthority && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.licenseIssuingAuthority.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                License Valid Upto *
              </label>
              <input
                {...register("licenseValidUpto")}
                type="date"
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.licenseValidUpto && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.licenseValidUpto.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Employment Information */}
        <div className="space-y-4">
          <h3 className="border-b pb-2 text-lg font-semibold text-gray-700">
            Employment Information
          </h3>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Area *
              </label>
              {isAdmin ? (
                <select
                  {...register("area")}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={loadingAreas}
                >
                  <option value="">
                    {loadingAreas ? "Loading areas..." : "Select area"}
                  </option>
                  {areas.map((area, index) => (
                    <option key={index} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  {...register("area")}
                  type="text"
                  value={watch("area") || user?.area || ""}
                  disabled
                  className="w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-gray-600 focus:outline-none"
                />
              )}
              {errors.area && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.area.message}
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Unit Deployed At
              </label>
              <input
                {...register("unitDeployedAt")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter deployment unit"
              />
              {errors.unitDeployedAt && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.unitDeployedAt.message}
                </p>
              )}
            </div>
            

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Deployed Date *
              </label>
              <input
                {...register("deployedDate")}
                type="date"
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {errors.deployedDate && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.deployedDate.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Post *
              </label>
              <input
                {...register("post")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Security Guard"
              />
              {errors.post && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.post.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Employee ID
              </label>
              <input
                {...register("employeeId")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., R1422"
              />
              {errors.employeeId && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.employeeId.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Nominee & Reference Information */}
        <div className="space-y-4">
          <h3 className="border-b pb-2 text-lg font-semibold text-gray-700">
            Nominee & Reference
          </h3>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Name Of Nominee Children's
              </label>
              <input
                {...register("nomineeRelation")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Children"
              />
              {errors.nomineeRelation && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.nomineeRelation.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Reference Person Name *
              </label>
              <input
                {...register("referencePersonName")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter reference person name"
              />
              {errors.referencePersonName && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.referencePersonName.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Gram Sarpanch Name
              </label>
              <input
                {...register("gramSarpanchName")}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter gram sarpanch name"
              />
              {errors.gramSarpanchName && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.gramSarpanchName.message}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Gram Sarpanch Phone
              </label>
              <input
                {...register("gramSarpanchPhone")}
                onChange={handleSarpanchPhoneChange}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter gram sarpanch phone number"
                maxLength={10}
                inputMode="numeric"
              />
              {errors.gramSarpanchPhone && (
                <p className="mt-1 text-sm text-red-500">
                  {errors.gramSarpanchPhone.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex justify-end space-x-4 border-t pt-6">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-gray-300 px-6 py-2 text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
            disabled={isSubmitting || isLoading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-md bg-blue-600 px-6 py-2 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            disabled={isSubmitting || isLoading}
          >
            {(() => {
              if (isSubmitting) return "Saving...";
              return gunman ? "Update" : "Create";
            })()}
          </button>
        </div>
      </form>
    </div>
  );
};

export default GunmanForm;
