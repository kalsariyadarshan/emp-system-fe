import React, { useEffect, useState } from "react";
import { Plus, X, Search, ArrowLeft } from "lucide-react";
import { ProtectedRoute } from "../components/AuthGuard";
import Header from "../components/Header";
import { biodataApi } from "../utils/biodata-api";
import type { QueryBiodataDto } from "../types/biodata";
import { clientCompanyApi } from "../utils/client-company-api";
import { salaryApi } from "../utils/salary-api";
import type { Biodata } from "../types/biodata";
import type { ClientCompany, Designation } from "../types/client-company";
import type { CreateSalaryDto, SalaryGroup, Salary, QuerySalaryDto } from "../types/salary";
import { useRouter } from "next/router";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const getDaysInMonth = (month: string, year?: number): number => {
  const monthIndex = MONTHS.indexOf(month);
  if (monthIndex === -1) return 31;

  const currentYear = year || new Date().getFullYear();
  return new Date(currentYear, monthIndex + 1, 0).getDate();
};

// Helper function to get effective days in month (user input or default)
const getEffectiveDaysInMonth = (month: string, monthDaysInput: string): number => {
  if (monthDaysInput && monthDaysInput.trim() !== "") {
    const parsed = parseFloat(monthDaysInput);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return getDaysInMonth(month);
};

interface GroupFormData {
  clientCompanyId: string;
  designation: string;
  designationAmount: string;
  days: string;
  pTax: boolean;
  medical: boolean;
  daysPresent: number[];
  extraDuties: string;
  extraDutiesDays: number[];
}

const GenerateSalaryPage: React.FC = () => {
  const router = useRouter();
  const [salaryId, setSalaryId] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedBiodata, setSelectedBiodata] = useState<Biodata | null>(null);
  const [biodataSearchTerm, setBiodataSearchTerm] = useState("");
  const [biodataSearchResults, setBiodataSearchResults] = useState<Biodata[]>(
    []
  );
  const [showBiodataSearch, setShowBiodataSearch] = useState(false);
  const [loadingBiodata, setLoadingBiodata] = useState(false);
  const [month, setMonth] = useState("");
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [monthDays, setMonthDays] = useState<string>("");
  const [mess, setMess] = useState("");
  const [advance, setAdvance] = useState<string[]>([""]);
  const [pf, setPf] = useState("");
  const [esic, setEsic] = useState("");
  const [uniform, setUniform] = useState("");
  const [previousMonths, setPreviousMonths] = useState<Array<{ month: string; netSalary: number }>>([]);
  const [groups, setGroups] = useState<GroupFormData[]>([
    {
      clientCompanyId: "",
      designation: "",
      designationAmount: "",
      days: "",
      pTax: false,
      medical: false,
      daysPresent: [],
      extraDuties: "",
      extraDutiesDays: [],
    },
  ]);
  const [clientCompanies, setClientCompanies] = useState<ClientCompany[]>([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loadingSalary, setLoadingSalary] = useState(false);

  // Helper function to get custom date range for a company
  const getCustomDateRange = (companyId: string, month: string, year?: number): { days: Array<{ day: number; monthName: string }>; enabled: boolean } => {
    const company = clientCompanies.find((c: ClientCompany) => c.id.toString() === companyId);
    
    if (!company || !company.enableCustomDateRange || !company.previousMonthDay || !company.currentMonthDay) {
      // Return default: current month's days
      const daysInMonth = getDaysInMonth(month, year);
      return {
        days: Array.from({ length: daysInMonth }, (_, i) => ({
          day: i + 1,
          monthName: month
        })),
        enabled: false
      };
    }

    const currentYear = year || new Date().getFullYear();
    const monthIndex = MONTHS.indexOf(month);
    const prevMonthIndex = monthIndex === 0 ? 11 : monthIndex - 1;
    const prevMonthName = MONTHS[prevMonthIndex] || '';
    const prevMonthYear = monthIndex === 0 ? currentYear - 1 : currentYear;
    const daysInPrevMonth = getDaysInMonth(prevMonthName, prevMonthYear);
    
    const days: Array<{ day: number; monthName: string }> = [];
    
    // Add days from previous month (e.g., 26-31 of December)
    for (let day = company.previousMonthDay; day <= daysInPrevMonth; day++) {
      days.push({ day, monthName: prevMonthName });
    }
    
    // Add days from current month (e.g., 1-25 of January)
    for (let day = 1; day <= company.currentMonthDay; day++) {
      days.push({ day, monthName: month });
    }
    
    return { days, enabled: true };
  };

  useEffect(() => {
    fetchClientCompanies();
  }, []);

  useEffect(() => {
    const { id } = router.query;
    if (id && typeof id === "string") {
      setSalaryId(id);
      setIsEditMode(true);
      loadSalaryData(id);
    }
  }, [router.query]);

  const loadSalaryData = async (id: string) => {
    try {
      setLoadingSalary(true);
      const salary: Salary = await salaryApi.getById(id);

      // Load biodata
      const biodata = await biodataApi.getById(salary.biodataId);
      setSelectedBiodata(biodata);
      setBiodataSearchTerm(`${biodata.name} (${biodata.employeeId})`);

      // Set form values
      setMonth(salary.month);
      setYear(salary.year || new Date(salary.createdAt).getFullYear());
      setMonthDays(salary.daysInMonth?.toString() || "");
      setMess(salary.mess?.toString() || "");
      setAdvance(salary.advance && salary.advance.length > 0 ? salary.advance.map(a => a.toString()) : [""]);
      setPf(salary.pf?.toString() || "");
      setEsic(salary.esic?.toString() || "");
      setUniform(salary.uniform?.toString() || "");
      setPreviousMonths(salary.previousMonths || []);

      // Set groups
      setGroups(
        salary.groups.map((group) => {
          const extraDutiesDays = group.extraDutiesDays || [];
          // If extraDutiesDays exists, use its length; otherwise use the old extraDuties value
          const extraDutiesValue = extraDutiesDays.length > 0 
            ? extraDutiesDays.length.toString() 
            : (group.extraDuties?.toString() || "");
          
          return {
            clientCompanyId: group.clientCompanyId,
            designation: group.designation,
            designationAmount: group.designationAmount,
            days: group.days.toString(),
            pTax: group.pTax,
            medical: group.medical,
            daysPresent: group.daysPresent || [],
            extraDuties: extraDutiesValue,
            extraDutiesDays: extraDutiesDays,
          };
        })
      );
    } catch (err) {
      setError("Failed to load salary data");
      console.error("Error loading salary:", err);
    } finally {
      setLoadingSalary(false);
    }
  };

  const fetchClientCompanies = async () => {
    try {
      setLoadingCompanies(true);
      const response = await clientCompanyApi.getAll({ page: 1, limit: 1000 });
      setClientCompanies(response.data);
    } catch (err) {
      console.error("Failed to fetch client companies:", err);
      setError("Failed to load client companies");
    } finally {
      setLoadingCompanies(false);
    }
  };

  const searchBiodata = async (searchTerm: string) => {
    if (!searchTerm.trim()) {
      setBiodataSearchResults([]);
      return;
    }

    try {
      setLoadingBiodata(true);
      const query: QueryBiodataDto = {
        page: 1,
        limit: 10,
        search: searchTerm,
      };
      const response = await biodataApi.getAll(query);
      setBiodataSearchResults(response.data);
    } catch (err) {
      console.error("Failed to search biodata:", err);
      setError("Failed to search biodata");
    } finally {
      setLoadingBiodata(false);
    }
  };

  const handleBiodataSearchChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = e.target.value;
    setBiodataSearchTerm(value);
    if (value.trim()) {
      searchBiodata(value);
      setShowBiodataSearch(true);
    } else {
      setBiodataSearchResults([]);
      setShowBiodataSearch(false);
    }
  };

  const handleSelectBiodata = async (biodata: Biodata) => {
    setSelectedBiodata(biodata);
    setBiodataSearchTerm(
      `${biodata.name} (${biodata.employeeId || biodata.aadharNumber})`
    );
    setShowBiodataSearch(false);
    setBiodataSearchResults([]);
    
    // Fetch previous months salary history for this biodata
    try {
      const query: QuerySalaryDto = {
        page: 1,
        limit: 1000, // Get all previous records
        biodataId: biodata.id,
        sortBy: "createdAt",
        sortOrder: "desc",
      };
      const response = await salaryApi.getAll(query);
      
      // Map to previous months format
      const previousMonthsData = response.data.map((salary) => ({
        month: salary.month,
        netSalary: salary.netSalary || 0,
      }));
      
      setPreviousMonths(previousMonthsData);
    } catch (err) {
      console.error("Failed to fetch previous months:", err);
      setPreviousMonths([]);
    }
  };

  const handleCompanyChange = (index: number, companyId: string) => {
    const company = clientCompanies.find((c) => c.id.toString() === companyId);
      const newGroups = [...groups];
      const currentGroup = newGroups[index];
      if (currentGroup) {
        newGroups[index] = {
          ...currentGroup,
          clientCompanyId: companyId,
          designation: "",
          designationAmount: "",
          pTax: company?.pTax || false,
          medical: company?.medical || false,
          daysPresent: currentGroup.daysPresent || [],
          extraDuties: currentGroup.extraDuties || "",
          extraDutiesDays: currentGroup.extraDutiesDays || [],
        };
        setGroups(newGroups);
      }
  };

  const handleDesignationChange = (index: number, designation: string) => {
    const group = groups[index];
    if (!group) return;

    const company = clientCompanies.find(
      (c) => c.id.toString() === group.clientCompanyId
    );
    const selectedDesignation = company?.designations.find(
      (d) => d.designation === designation
    );

    const newGroups = [...groups];
    const currentGroup = newGroups[index];
    if (currentGroup) {
      newGroups[index] = {
        ...currentGroup,
        designation,
        designationAmount: selectedDesignation?.basicPay || "",
      };
      setGroups(newGroups);
    }
  };

  const handleAddGroup = () => {
    setGroups([
      ...groups,
      {
        clientCompanyId: "",
        designation: "",
        designationAmount: "",
        days: "",
        pTax: false,
        medical: false,
        daysPresent: [],
        extraDuties: "",
        extraDutiesDays: [],
      },
    ]);
  };

  const handleRemoveGroup = (index: number) => {
    if (groups.length > 1) {
      setGroups(groups.filter((_, i) => i !== index));
    }
  };

  const handleGroupChange = (
    index: number,
    field: keyof GroupFormData,
    value: string | boolean
  ) => {
    const newGroups = [...groups];
    const currentGroup = newGroups[index];
    if (currentGroup) {
      newGroups[index] = {
        ...currentGroup,
        [field]: value,
      };
      setGroups(newGroups);
    }
  };

  const getDesignationsForCompany = (companyId: string): Designation[] => {
    const company = clientCompanies.find((c) => c.id.toString() === companyId);
    return company?.designations || [];
  };

  const calculateSalary = () => {
    if (!month) return null;

    const daysInMonth = getEffectiveDaysInMonth(month, monthDays);
    const calculations = groups
      .filter((group) => group.designationAmount && group.days)
      .map((group) => {
        const salaryAmount = parseFloat(group.designationAmount) || 0;
        const days = parseFloat(group.days) || 0;
        const dailyRate = salaryAmount / daysInMonth;
        const calculatedSalary = dailyRate * days;

        return {
          designation: group.designation,
          salaryAmount,
          days,
          daysInMonth,
          dailyRate,
          calculatedSalary,
        };
      });

    return calculations.length > 0 ? calculations : null;
  };

  const calculateMedicalDeduction = (): number => {
    const hasMedical = groups.some((group) => group.medical === true);
    return hasMedical ? 50 : 0;
  };

  const calculatePtaxTotal = (): number => {
    // Sum all calculatedSalary from groups where pTax is true
    const ptaxGroups = groups.filter((group) => group.pTax === true);
    if (ptaxGroups.length === 0) return 0;

    if (!month) return 0;
    const daysInMonth = getEffectiveDaysInMonth(month, monthDays);

    let totalPtaxSalary = 0;
    ptaxGroups.forEach((group) => {
      if (group.designationAmount && group.days) {
        const salaryAmount = parseFloat(group.designationAmount) || 0;
        const days = parseFloat(group.days) || 0;
        const dailyRate = salaryAmount / daysInMonth;
        const calculatedSalary = dailyRate * days;
        totalPtaxSalary += calculatedSalary;
      }
    });

    // Apply tax brackets
    if (totalPtaxSalary <= 3000) return 0;
    if (totalPtaxSalary <= 6000) return 20;
    if (totalPtaxSalary <= 9000) return 80;
    if (totalPtaxSalary <= 12000) return 150;
    return 200;
  };

  const calculateTotalAdvance = (): number => {
    return advance.reduce((sum, val) => {
      const num = parseFloat(val) || 0;
      return sum + num;
    }, 0);
  };

  const calculateExtraDutiesAmount = (): number => {
    return groups.reduce((sum, group) => {
      const extraDutiesCount = group.extraDutiesDays?.length || 0;
      return sum + (extraDutiesCount * 100); // ₹100 per extra duty day
    }, 0);
  };

  const calculateTotalSalary = (): number => {
    const calculations = calculateSalary();
    if (!calculations) return 0;
    const baseSalary = calculations.reduce((sum, calc) => sum + calc.calculatedSalary, 0);
    const extraDutiesAmount = calculateExtraDutiesAmount();
    return baseSalary + extraDutiesAmount;
  };

  const validateForm = (): boolean => {
    if (!selectedBiodata) {
      setError("Please select a biodata");
      return false;
    }
    if (!month) {
      setError("Please select a month");
      return false;
    }
    for (let i = 0; i < groups.length; i++) {
      const group = groups[i];
      if (!group) {
        setError(`Group ${i + 1} is invalid`);
        return false;
      }
      if (!group.clientCompanyId) {
        setError(`Please select a client company for group ${i + 1}`);
        return false;
      }
      if (!group.designation) {
        setError(`Please select a designation for group ${i + 1}`);
        return false;
      }
      if (!group.days || parseFloat(group.days) <= 0) {
        setError(`Please enter valid days for group ${i + 1}`);
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!validateForm()) {
      return;
    }

    try {
      setSubmitting(true);
      const daysInMonth = getEffectiveDaysInMonth(month, monthDays);
      // Calculate full precision values (no rounding) for database storage
      const baseSalary = calculateSalary()?.reduce((sum, calc) => sum + calc.calculatedSalary, 0) || 0;
      const extraDutiesAmount = calculateExtraDutiesAmount();
      const totalSalary = baseSalary + extraDutiesAmount;
      const medicalDeduction = calculateMedicalDeduction();
      const ptaxTotal = calculatePtaxTotal();
      const uniformAmount = parseFloat(uniform) || 0;
      const messAmount = parseFloat(mess) || 0;
      const pfAmount = parseFloat(pf) || 0;
      const esicAmount = parseFloat(esic) || 0;
      const advanceAmounts = advance.filter(a => a.trim() !== "").map(a => parseFloat(a) || 0);
      const totalAdvance = advanceAmounts.reduce((sum, val) => sum + val, 0);
      
      const netSalary = totalSalary - medicalDeduction - uniformAmount - messAmount - totalAdvance - pfAmount - esicAmount - ptaxTotal;

      const salaryData: CreateSalaryDto = {
        biodataId: selectedBiodata!.id,
        month,
        year,
        groups: groups.map((group) => {
          const salaryAmount = parseFloat(group.designationAmount) || 0;
          const days = parseFloat(group.days) || 0;
          // Store full precision values (no rounding)
          const dailyRate = daysInMonth > 0 ? salaryAmount / daysInMonth : 0;
          const calculatedSalary = dailyRate * days;

          return {
            clientCompanyId: group.clientCompanyId,
            designation: group.designation,
            designationAmount: group.designationAmount,
            days: days,
            pTax: group.pTax,
            medical: group.medical,
            dailyRate: dailyRate,
            calculatedSalary: calculatedSalary,
            daysPresent: group.daysPresent || [],
            extraDuties: group.extraDutiesDays?.length || parseFloat(group.extraDuties) || 0,
            extraDutiesDays: group.extraDutiesDays || [],
          };
        }) as SalaryGroup[],
        mess: messAmount,
        advance: advanceAmounts,
        pf: pfAmount,
        esic: esicAmount,
        uniform: uniformAmount,
        ptaxTotal: ptaxTotal,
        daysInMonth,
        totalSalary,
        medicalDeduction,
        netSalary,
      };

      if (isEditMode && salaryId) {
        await salaryApi.update(salaryId, salaryData);
        setSuccess("Salary record updated successfully!");
        setTimeout(() => {
          router.push("/salary-list");
        }, 1500);
      } else {
        await salaryApi.create(salaryData);
        setSuccess("Salary record created successfully!");
        setTimeout(() => {
          router.push("/salary-list");
        }, 1500);
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message ? "Salary for this biodata and month already exists. No need to generate it again." : 
          (isEditMode
            ? "Failed to update salary record"
            : "Failed to create salary record")
      );
      console.error("Error creating salary:", err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <Header currentPage="genrate-salary" />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-8">
            <button
              type="button"
              onClick={() => router.push("/salary-list")}
              className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Salary List
            </button>
            <div className="text-center sm:text-left">
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                {isEditMode ? "Edit Salary" : "Generate Salary"}
              </h1>
              <p className="mt-2 text-gray-600">
                {isEditMode
                  ? "Update salary record"
                  : "Create salary records for employees"}
              </p>
            </div>
          </div>

          {loadingSalary && (
            <div className="mb-4 rounded-md bg-blue-50 p-4">
              <p className="text-sm text-blue-800">Loading salary data...</p>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          {success && (
            <div className="mb-4 rounded-md bg-green-50 p-4">
              <div className="text-sm text-green-700">{success}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="rounded-lg bg-white shadow">
            <div className="space-y-6 p-4 sm:p-6">
              {/* Biodata Selection */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Select Biodata <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="relative">
                    <input
                      type="text"
                      value={biodataSearchTerm}
                      onChange={handleBiodataSearchChange}
                      onFocus={() => {
                        if (biodataSearchTerm.trim()) {
                          setShowBiodataSearch(true);
                        }
                      }}
                      placeholder="Search biodata by name, employee ID, or Aadhar number..."
                      className="w-full rounded-md border border-gray-300 px-4 py-2 pl-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    />
                    <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  </div>
                  {showBiodataSearch && biodataSearchResults.length > 0 && (
                    <div className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md border border-gray-200 bg-white shadow-lg">
                      {loadingBiodata ? (
                        <div className="p-4 text-center text-gray-500">
                          Searching...
                        </div>
                      ) : (
                        biodataSearchResults.map((biodata) => (
                          <button
                            key={biodata.id}
                            type="button"
                            onClick={() => handleSelectBiodata(biodata)}
                            className="w-full border-b border-gray-100 px-4 py-2 text-left last:border-b-0 hover:bg-gray-50"
                          >
                            <div className="font-medium text-gray-900">
                              {biodata.name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {biodata.employeeId &&
                                `ID: ${biodata.employeeId} • `}
                              Aadhar: {biodata.aadharNumber}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
                {selectedBiodata && (
                  <div className="mt-4 flex flex-col items-start gap-3 rounded-lg bg-gray-50 p-4 sm:flex-row sm:items-center">
                    {selectedBiodata.photo && (
                      <img
                        src={selectedBiodata.photo}
                        alt={selectedBiodata.name}
                        className="h-20 w-20 rounded-full border-2 border-gray-300 object-cover"
                      />
                    )}
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {selectedBiodata.name}
                      </div>
                      <div className="text-sm text-gray-600">
                        {selectedBiodata.employeeId &&
                          `ID: ${selectedBiodata.employeeId} • `}
                        Aadhar: {selectedBiodata.aadharNumber}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Month and Year Selection */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Month <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={month}
                    onChange={(e) => {
                      setMonth(e.target.value);
                      // Reset monthDays when month changes
                      setMonthDays("");
                    }}
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    required
                  >
                    <option value="">Select month</option>
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Year <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    required
                  >
                    {Array.from({ length: 10 }, (_, i) => {
                      const yearOption = new Date().getFullYear() - i;
                      return (
                        <option key={yearOption} value={yearOption}>
                          {yearOption}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Month Days (Optional)
                  </label>
                  <input
                    type="number"
                    value={monthDays}
                    onChange={(e) => {
                      const enteredValue = e.target.value;
                      let valueToSet = enteredValue;
                      
                      // If a value is entered and it exceeds 31, replace with 31
                      if (enteredValue && parseFloat(enteredValue) > 31) {
                        valueToSet = "31";
                      }
                      
                      setMonthDays(valueToSet);
                    }}
                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    placeholder={month ? `Default: ${getDaysInMonth(month, year)}` : "Enter days"}
                    min="1"
                    max="31"
                    step="1"
                  />
                  {month && !monthDays && (
                    <p className="mt-1 text-xs text-gray-500">
                      Default: {getDaysInMonth(month, year)} days
                    </p>
                  )}
                </div>
              </div>

              {/* Groups Section */}
              <div>
                <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <label className="block text-sm font-medium text-gray-700">
                    Groups
                  </label>
                  <button
                    type="button"
                    onClick={handleAddGroup}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 sm:w-auto"
                  >
                    <Plus className="h-4 w-4" />
                    Add Group
                  </button>
                </div>

                <div className="space-y-4">
                  {groups.map((group, index) => (
                    <div
                      key={index}
                      className="rounded-lg border border-gray-200 p-4"
                    >
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <h3 className="text-sm font-medium text-gray-900">
                          Group {index + 1}
                        </h3>
                        {groups.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveGroup(index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {/* Client Company */}
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            Client Company{" "}
                            <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={group.clientCompanyId}
                            onChange={(e) =>
                              handleCompanyChange(index, e.target.value)
                            }
                            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                            required
                            disabled={loadingCompanies}
                          >
                            <option value="">
                              {loadingCompanies
                                ? "Loading companies..."
                                : "Select company"}
                            </option>
                            {clientCompanies.map((company) => (
                              <option key={company.id} value={company.id}>
                                {company.clientCompanyName}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Designation */}
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            Designation <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={group.designation}
                            onChange={(e) =>
                              handleDesignationChange(index, e.target.value)
                            }
                            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                            required
                            disabled={!group.clientCompanyId}
                          >
                            <option value="">Select designation</option>
                            {getDesignationsForCompany(
                              group.clientCompanyId
                            ).map((des) => (
                              <option
                                key={des.designation}
                                value={des.designation}
                              >
                                {des.designation}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Designation Amount */}
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            Designation Amount
                          </label>
                          <input
                            type="text"
                            value={group.designationAmount}
                            readOnly
                            className="w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                            placeholder="Auto-filled"
                          />
                        </div>

                        {/* Days */}
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            Days <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            value={group.days}
                            onChange={(e) => {
                              const maxDays = month ? getEffectiveDaysInMonth(month, monthDays) : 31;
                              const enteredValue = e.target.value;
                              let valueToSet = enteredValue;
                              
                              // If a value is entered and it exceeds max, replace with max
                              if (enteredValue && parseFloat(enteredValue) > maxDays) {
                                valueToSet = maxDays.toString();
                              }
                              
                              handleGroupChange(index, "days", valueToSet);
                            }}
                            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                            placeholder="Enter days"
                            min="1"
                            max={month ? getEffectiveDaysInMonth(month, monthDays) : 31}
                            required
                          />
                        </div>

                        {/* P-Tax */}
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            P-Tax
                          </label>
                          <div className="flex items-center">
                            <div
                              className={`relative inline-flex h-6 w-11 items-center rounded-full opacity-50 transition-colors ${
                                group.pTax ? "bg-indigo-600" : "bg-gray-200"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={group.pTax}
                                disabled
                                className="sr-only"
                                readOnly
                              />
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                  group.pTax ? "translate-x-6" : "translate-x-1"
                                }`}
                              />
                            </div>
                            <span className="ml-3 text-sm text-gray-600">
                              {group.pTax ? "Yes" : "No"}
                            </span>
                          </div>
                        </div>

                        {/* Medical */}
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            Medical
                          </label>
                          <div className="flex items-center">
                            <div
                              className={`relative inline-flex h-6 w-11 items-center rounded-full opacity-50 transition-colors ${
                                group.medical ? "bg-indigo-600" : "bg-gray-200"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={group.medical}
                                disabled
                                className="sr-only"
                                readOnly
                              />
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                  group.medical
                                    ? "translate-x-6"
                                    : "translate-x-1"
                                }`}
                              />
                            </div>
                            <span className="ml-3 text-sm text-gray-600">
                              {group.medical ? "Yes" : "No"}
                            </span>
                          </div>
                        </div>

                        {/* Extra Duties Input */}
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">
                            Extra Duties (Number of days)
                          </label>
                          <input
                            type="number"
                            value={group.extraDuties}
                            onChange={(e) => {
                              const newGroups = [...groups];
                              const currentGroup = newGroups[index];
                              if (currentGroup) {
                                const newValue = e.target.value;
                                currentGroup.extraDuties = newValue;
                                // If reducing the count, remove excess extra duties days
                                const maxExtraDuties = parseFloat(newValue) || 0;
                                if (currentGroup.extraDutiesDays.length > maxExtraDuties) {
                                  currentGroup.extraDutiesDays = currentGroup.extraDutiesDays.slice(0, maxExtraDuties);
                                }
                                setGroups(newGroups);
                              }
                            }}
                            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                            placeholder="Enter number of extra duty days"
                            min="0"
                            step="1"
                          />
                          {group.extraDuties && parseFloat(group.extraDuties) > 0 && (
                            <p className="mt-1 text-xs text-gray-500">
                              Select {group.extraDuties} day(s) below (₹{parseFloat(group.extraDuties) * 100} will be added)
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Days Present Selection */}
                      {month && group.clientCompanyId && (
                        <div className="mt-4">
                          <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <label className="block text-sm font-medium text-gray-700">
                              Days Present (Select dates)
                            </label>
                            {group.days && parseFloat(group.days) > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const newGroups = [...groups];
                                  const currentGroup = newGroups[index];
                                  if (currentGroup) {
                                    const daysCount = parseFloat(group.days) || 0;
                                    const dateRange = getCustomDateRange(group.clientCompanyId, month, year);
                                    const daysToSelect = Math.min(daysCount, dateRange.days.length);
                                    
                                    // Select first N days from the date range
                                    currentGroup.daysPresent = dateRange.days
                                      .slice(0, daysToSelect)
                                      .map(d => d.day);
                                    setGroups(newGroups);
                                  }
                                }}
                                className="w-full rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700 sm:w-auto"
                              >
                                Select All ({group.days} days)
                              </button>
                            )}
                          </div>
                          <div className="rounded-md border border-gray-300 bg-white p-3">
                            {(() => {
                              const dateRange = getCustomDateRange(group.clientCompanyId, month);
                              const daysCount = parseFloat(group.days) || 0;
                              
                              // Group days by month
                              const daysByMonth: Record<string, number[]> = {};
                              dateRange.days.forEach(({ day, monthName }) => {
                                if (!daysByMonth[monthName]) {
                                  daysByMonth[monthName] = [];
                                }
                                daysByMonth[monthName]?.push(day);
                              });

                              return (
                                <>
                                  {Object.entries(daysByMonth).map(([monthName, days]) => (
                                    <div key={monthName} className="mb-3 last:mb-0">
                                      <div className="mb-2 text-xs font-semibold text-gray-700 uppercase">
                                        {monthName}
                                      </div>
                                      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
                                        {days.map((day) => {
                                          const isPresent = group.daysPresent.includes(day);
                                          const isExtraDuty = group.extraDutiesDays.includes(day);
                                          const isDisabled = group.daysPresent.length >= daysCount && !isPresent;
                                          const maxExtraDuties = parseFloat(group.extraDuties) || 0;
                                          const isExtraDutyDisabled = maxExtraDuties > 0 && group.extraDutiesDays.length >= maxExtraDuties && !isExtraDuty;
                                          const showExtraDutyCheckbox = maxExtraDuties > 0;
                                          
                                          const handleBoxClick = (e: React.MouseEvent) => {
                                            // Don't trigger if clicking directly on checkboxes
                                            if ((e.target as HTMLElement).tagName === 'INPUT') {
                                              return;
                                            }
                                            
                                            const newGroups = [...groups];
                                            const currentGroup = newGroups[index];
                                            if (currentGroup && !isDisabled) {
                                              if (!isPresent) {
                                                // Only allow selection if under the days limit
                                                if (currentGroup.daysPresent.length < daysCount) {
                                                  currentGroup.daysPresent = [
                                                    ...currentGroup.daysPresent,
                                                    day,
                                                  ].sort((a, b) => a - b);
                                                  setGroups(newGroups);
                                                }
                                              } else {
                                                // Deselect if already selected
                                                currentGroup.daysPresent =
                                                  currentGroup.daysPresent.filter(
                                                    (d) => d !== day
                                                  );
                                                setGroups(newGroups);
                                              }
                                            }
                                          };

                                          const handleDaysPresentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
                                            e.stopPropagation();
                                            const newGroups = [...groups];
                                            const currentGroup = newGroups[index];
                                            if (currentGroup) {
                                              if (e.target.checked) {
                                                // Only allow selection if under the days limit
                                                if (currentGroup.daysPresent.length < daysCount) {
                                                  currentGroup.daysPresent = [
                                                    ...currentGroup.daysPresent,
                                                    day,
                                                  ].sort((a, b) => a - b);
                                                }
                                              } else {
                                                currentGroup.daysPresent =
                                                  currentGroup.daysPresent.filter(
                                                    (d) => d !== day
                                                  );
                                              }
                                              setGroups(newGroups);
                                            }
                                          };

                                          const handleExtraDutyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
                                            e.stopPropagation();
                                            const newGroups = [...groups];
                                            const currentGroup = newGroups[index];
                                            if (currentGroup) {
                                              if (e.target.checked) {
                                                // Only allow selection if under the extra duties limit
                                                if (currentGroup.extraDutiesDays.length < maxExtraDuties) {
                                                  currentGroup.extraDutiesDays = [
                                                    ...currentGroup.extraDutiesDays,
                                                    day,
                                                  ].sort((a, b) => a - b);
                                                }
                                              } else {
                                                currentGroup.extraDutiesDays =
                                                  currentGroup.extraDutiesDays.filter(
                                                    (d) => d !== day
                                                  );
                                              }
                                              setGroups(newGroups);
                                            }
                                          };

                                          return (
                                            <div
                                              key={`${monthName}-${day}`}
                                              onClick={handleBoxClick}
                                              className={`flex items-center gap-1 rounded border px-2 py-1 text-xs cursor-pointer ${
                                                isDisabled && !isPresent ? 'opacity-50 cursor-not-allowed' : ''
                                              } ${isPresent ? 'border-indigo-300 bg-indigo-50' : 'border-gray-300 bg-white hover:bg-gray-50'} ${
                                                isExtraDuty ? 'border-orange-400 bg-orange-100' : ''
                                              }`}
                                            >
                                              {/* Left Checkbox - Regular Days Present */}
                                              <label className="flex cursor-pointer items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                                <input
                                                  type="checkbox"
                                                  checked={isPresent}
                                                  disabled={isDisabled}
                                                  onChange={handleDaysPresentChange}
                                                  className="h-3 w-3 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 disabled:cursor-not-allowed"
                                                />
                                              </label>
                                              
                                              {/* Day Number */}
                                              <span className={`flex-1 text-center ${isPresent ? 'font-semibold text-indigo-700' : 'text-gray-700'}`}>
                                                {day}
                                              </span>
                                              
                                              {/* Right Checkbox - Extra Duties (only show if extraDuties > 0) */}
                                              {showExtraDutyCheckbox && (
                                                <label className="flex cursor-pointer items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                                  <input
                                                    type="checkbox"
                                                    checked={isExtraDuty}
                                                    disabled={isExtraDutyDisabled}
                                                    onChange={handleExtraDutyChange}
                                                    className="h-3 w-3 rounded border-orange-300 text-orange-600 focus:ring-orange-500 disabled:cursor-not-allowed"
                                                  />
                                                </label>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ))}
                                  <div className="mt-3 space-y-1 text-xs">
                                    {group.daysPresent.length > 0 && (
                                      <div className="text-gray-600">
                                        Days Present: {group.daysPresent.join(", ")} (
                                        {group.daysPresent.length} / {group.days || 0} days)
                                      </div>
                                    )}
                                    {group.extraDutiesDays.length > 0 && (
                                      <div className="text-orange-700 font-medium">
                                        Extra Duties: {group.extraDutiesDays.join(", ")} (
                                        {group.extraDutiesDays.length} / {group.extraDuties || 0} days) = ₹{group.extraDutiesDays.length * 100}
                                      </div>
                                    )}
                                  </div>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Additional Fields */}
              <div className="border-t border-gray-200 pt-4">
                <h3 className="mb-4 text-sm font-medium text-gray-900">
                  Additional Deductions
                </h3>
                <div className="mb-4">
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Advance
                  </label>
                  <div className="space-y-2">
                    {advance.map((adv, index) => (
                      <div key={index} className="flex gap-2">
                        <input
                          type="number"
                          value={adv}
                          onChange={(e) => {
                            const newAdvance = [...advance];
                            newAdvance[index] = e.target.value;
                            setAdvance(newAdvance);
                          }}
                          className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                          placeholder="Enter amount"
                          min="0"
                          step="0.01"
                        />
                        {index !== advance.length - 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const newAdvance = advance.filter((_, i) => i !== index);
                              setAdvance(newAdvance.length > 0 ? newAdvance : [""]);
                            }}
                            className="rounded-md border border-red-300 bg-white px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                        {index === advance.length - 1 && (
                          <button
                            type="button"
                            onClick={() => setAdvance([...advance, ""])}
                            className="rounded-md border border-indigo-300 bg-white px-3 py-2 text-sm text-indigo-600 hover:bg-indigo-50"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {/* Mess */}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Mess
                    </label>
                    <input
                      type="number"
                      value={mess}
                      onChange={(e) => setMess(e.target.value)}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                      placeholder="Enter amount"
                      min="0"
                      step="0.01"
                    />
                  </div>

                  {/* PF */}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      PF
                    </label>
                    <input
                      type="number"
                      value={pf}
                      onChange={(e) => setPf(e.target.value)}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                      placeholder="Enter amount"
                      min="0"
                      step="0.01"
                    />
                  </div>

                  {/* ESIC */}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      ESIC
                    </label>
                    <input
                      type="number"
                      value={esic}
                      onChange={(e) => setEsic(e.target.value)}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                      placeholder="Enter amount"
                      min="0"
                      step="0.01"
                    />
                  </div>

                  {/* Uniform */}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Uniform
                    </label>
                    <input
                      type="number"
                      value={uniform}
                      onChange={(e) => setUniform(e.target.value)}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                      placeholder="Enter amount"
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>
              </div>

              {/* Calculation Display */}
              {month && calculateSalary() && (
                <div className="border-t border-gray-200 pt-4">
                  <h3 className="mb-4 text-sm font-medium text-gray-900">
                    Salary Calculation
                  </h3>
                  <div className="space-y-4 rounded-lg bg-gray-50 p-4">
                    {/* {calculateSalary()?.map((calc, index) => (
                      <div
                        key={index}
                        className="border-b border-gray-200 pb-3 last:border-b-0 last:pb-0"
                      >
                        <div className="space-y-1 text-sm text-gray-700">
                          <div>
                            <span className="font-medium">Designation:</span>{" "}
                            {calc.designation}
                          </div>
                          <div>
                            <span className="font-medium">Salary:</span> ₹
                            {calc.salaryAmount.toLocaleString("en-IN")}
                          </div>
                          <div>
                            <span className="font-medium">Days Worked:</span>{" "}
                            {calc.days} days
                          </div>
                          <div className="mt-2 border-l-2 border-gray-300 pl-4 text-xs text-gray-600">
                            <div>
                              Calculation: ₹
                              {calc.salaryAmount.toLocaleString("en-IN")} ÷{" "}
                              {calc.daysInMonth} (days in {month})
                            </div>
                            <div>= ₹{calc.dailyRate.toFixed(2)} per day</div>
                            <div className="mt-1">
                              ₹{calc.dailyRate.toFixed(2)} × {calc.days} days
                            </div>
                          </div>
                          <div className="mt-2 font-semibold text-indigo-600">
                            Answer: ₹{calc.calculatedSalary.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    ))} */}

                    {calculateSalary() && calculateSalary()!.length > 0 && (
                      <div className="mt-3 border-t border-gray-300 pt-3">
                        {/* P-Tax Calculation Breakdown */}
                        {groups.some((g) => g.pTax) && (
                          <div className="mb-4 rounded-lg bg-blue-50 p-3">
                            <div className="mb-2 text-sm font-semibold text-blue-900">
                              P-Tax Calculation:
                            </div>
                            {groups
                              .filter((g) => g.pTax)
                              .map((group, idx) => {
                                if (!month) return null;
                                const daysInMonth = getEffectiveDaysInMonth(month, monthDays);
                                const salaryAmount = parseFloat(group.designationAmount) || 0;
                                const days = parseFloat(group.days) || 0;
                                const dailyRate = salaryAmount / daysInMonth;
                                const calculatedSalary = Math.round(dailyRate * days);
                                return (
                                  <div
                                    key={idx}
                                    className="mb-1 text-xs text-blue-800"
                                  >
                                    {idx + 1}. {group.designation}: ₹
                                    {calculatedSalary}
                                  </div>
                                );
                              })}
                            <div className="mt-2 border-t border-blue-200 pt-2">
                              <div className="flex items-center justify-between text-sm">
                                <span className="font-medium text-blue-900">
                                  Total P-Tax Salary:
                                </span>
                                <span className="font-semibold text-blue-900">
                                  ₹
                                  {(() => {
                                    if (!month) return "0";
                                    const daysInMonth = getEffectiveDaysInMonth(month, monthDays);
                                    return Math.round(
                                      groups
                                        .filter((g) => g.pTax)
                                        .reduce((sum, group) => {
                                          const salaryAmount = parseFloat(group.designationAmount) || 0;
                                          const days = parseFloat(group.days) || 0;
                                          const dailyRate = salaryAmount / daysInMonth;
                                          const calculatedSalary = dailyRate * days;
                                          return sum + calculatedSalary;
                                        }, 0)
                                    );
                                  })()}
                                </span>
                              </div>
                              <div className="mt-1 flex items-center justify-between text-sm">
                                <span className="font-medium text-blue-900">
                                  P-Tax Amount:
                                </span>
                                <span className="font-semibold text-blue-900">
                                  ₹{Math.round(calculatePtaxTotal())}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-gray-900">
                            Base Salary:
                          </span>
                          <span className="font-semibold text-indigo-600">
                            ₹{Math.round(calculateSalary()?.reduce((sum, calc) => sum + calc.calculatedSalary, 0) || 0)}
                          </span>
                        </div>
                        {calculateExtraDutiesAmount() > 0 && (
                          <div className="mt-2 flex items-center justify-between gap-2 text-orange-600">
                            <span className="font-medium">
                              Extra Duties ({groups.reduce((sum, g) => sum + (g.extraDutiesDays?.length || 0), 0)} days):
                            </span>
                            <span className="font-semibold">
                              + ₹{Math.round(calculateExtraDutiesAmount())}
                            </span>
                          </div>
                        )}
                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-gray-300 pt-2">
                          <span className="font-medium text-gray-900">
                            Total Salary:
                          </span>
                          <span className="font-semibold text-indigo-600">
                            ₹{Math.round(calculateTotalSalary())}
                          </span>
                        </div>
                        {calculateMedicalDeduction() > 0 && (
                          <div className="mt-2 flex items-center justify-between gap-2 text-red-600">
                            <span className="font-medium">
                              Medical Deduction:
                            </span>
                            <span className="font-semibold">
                              - ₹{calculateMedicalDeduction()}
                            </span>
                          </div>
                        )}
                        {uniform && parseFloat(uniform) > 0 && (
                          <div className="mt-2 flex items-center justify-between gap-2 text-red-600">
                            <span className="font-medium">Uniform:</span>
                            <span className="font-semibold">
                              - ₹{Math.round(parseFloat(uniform) || 0)}
                            </span>
                          </div>
                        )}
                        {mess && parseFloat(mess) > 0 && (
                          <div className="mt-2 flex items-center justify-between gap-2 text-red-600">
                            <span className="font-medium">Mess:</span>
                            <span className="font-semibold">
                              - ₹{Math.round(parseFloat(mess) || 0)}
                            </span>
                          </div>
                        )}
                        {calculateTotalAdvance() > 0 && (
                          <div className="mt-2 flex items-center justify-between gap-2 text-red-600">
                            <span className="font-medium">Advance:</span>
                            <span className="font-semibold">
                              - ₹{Math.round(calculateTotalAdvance())}
                            </span>
                          </div>
                        )}
                        {pf && parseFloat(pf) > 0 && (
                          <div className="mt-2 flex items-center justify-between gap-2 text-red-600">
                            <span className="font-medium">PF:</span>
                            <span className="font-semibold">
                              - ₹{Math.round(parseFloat(pf) || 0)}
                            </span>
                          </div>
                        )}
                        {esic && parseFloat(esic) > 0 && (
                          <div className="mt-2 flex items-center justify-between gap-2 text-red-600">
                            <span className="font-medium">ESIC:</span>
                            <span className="font-semibold">
                              - ₹{Math.round(parseFloat(esic) || 0)}
                            </span>
                          </div>
                        )}
                        {calculatePtaxTotal() > 0 && (
                          <div className="mt-2 flex items-center justify-between gap-2 text-red-600">
                            <span className="font-medium">P-Tax:</span>
                            <span className="font-semibold">
                              - ₹{Math.round(calculatePtaxTotal())}
                            </span>
                          </div>
                        )}
                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-gray-300 pt-2">
                          <span className="font-bold text-gray-900">
                            Net Salary:
                          </span>
                          <span className="text-lg font-bold text-indigo-600">
                            ₹
                            {Math.round(
                              calculateTotalSalary() -
                              calculateMedicalDeduction() -
                              (parseFloat(uniform) || 0) -
                              (parseFloat(mess) || 0) -
                              calculateTotalAdvance() -
                              (parseFloat(pf) || 0) -
                              (parseFloat(esic) || 0) -
                              calculatePtaxTotal()
                            )}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex flex-col gap-3 border-t border-gray-200 pt-4 sm:flex-row sm:justify-end">
                {!isEditMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBiodata(null);
                      setBiodataSearchTerm("");
                      setMonth("");
                      setYear(new Date().getFullYear());
                      setMonthDays("");
                      setMess("");
                      setAdvance([""]);
                      setPf("");
                      setEsic("");
                      setUniform("");
                      setPreviousMonths([]);
                      setGroups([
                        {
                          clientCompanyId: "",
                          designation: "",
                          designationAmount: "",
                          days: "",
                          pTax: false,
                          medical: false,
                          daysPresent: [],
                          extraDuties: "",
                          extraDutiesDays: [],
                        },
                      ]);
                      setError(null);
                      setSuccess(null);
                    }}
                    className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 sm:w-auto"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  {submitting
                    ? isEditMode
                      ? "Updating..."
                      : "Submitting..."
                    : isEditMode
                    ? "Update Salary"
                    : "Generate Salary"}
                </button>
              </div>
            </div>
          </form>

          {/* Previous Months Data */}
          {selectedBiodata && previousMonths.length > 0 && (
            <div className="mt-6 rounded-lg bg-white shadow">
              <div className="border-b border-gray-200 px-6 py-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Months Salary History
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Salary records for {selectedBiodata.name}
                </p>
              </div>
              <div className="p-6">
                <div className="space-y-3">
                  {previousMonths.map((prev, index) => (
                    <div
                      key={index}
                      className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="font-medium text-gray-900">
                          {prev.month}
                        </div>
                      </div>
                      <div className="text-lg font-semibold text-indigo-600">
                        ₹{Math.round(prev.netSalary).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          {/* Show message when biodata is selected but no previous months */}
          {selectedBiodata && previousMonths.length === 0 && !loadingSalary && (
            <div className="mt-6 rounded-lg bg-white shadow">
              <div className="border-b border-gray-200 px-6 py-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Months Salary History
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Salary records for {selectedBiodata.name}
                </p>
              </div>
              <div className="p-6 text-center text-gray-500">
                <p>No previous salary records found for this employee.</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
};

export default GenerateSalaryPage;
