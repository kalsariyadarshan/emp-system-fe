import React, { useEffect, useState } from "react";
import { ArrowLeft, Eye, Plus, Search, X } from "lucide-react";
import { useRouter } from "next/router";
import Header from "../components/Header";
import { ProtectedRoute } from "../components/AuthGuard";
import { attendanceApi } from "../utils/attendance-api";
import { biodataApi } from "../utils/biodata-api";
import { clientCompanyApi } from "../utils/client-company-api";
import type { Biodata } from "../types/biodata";
import type { ClientCompany } from "../types/client-company";
import type { Attendance, AttendanceGroup, CreateAttendanceDto } from "../types/attendance";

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

interface GroupFormData {
  clientCompanyId: string;
  designation: string;
  designationAmount: string;
  days: string;
  extraDuties: string;
  daysPresent: number[];
  extraDutiesDays: number[];
}

const createEmptyGroup = (): GroupFormData => ({
  clientCompanyId: "",
  designation: "",
  designationAmount: "",
  days: "",
  extraDuties: "",
  daysPresent: [],
  extraDutiesDays: [],
});

const getDaysInMonth = (month: string, year: number) => {
  const monthIndex = MONTHS.indexOf(month);
  return new Date(year, monthIndex + 1, 0).getDate();
};

const getDateRange = (
  company: ClientCompany | undefined,
  month: string,
  year: number,
): Array<{ day: number; label: string }> => {
  const monthIndex = MONTHS.indexOf(month);
  const prevMonthIndex = monthIndex === 0 ? 11 : monthIndex - 1;
  const prevMonthName = MONTHS[prevMonthIndex] || "";
  const prevMonthYear = monthIndex === 0 ? year - 1 : year;

  if (
    company?.enableCustomDateRange &&
    company.previousMonthDay !== undefined &&
    company.currentMonthDay !== undefined
  ) {
    const prevMonthDays = getDaysInMonth(prevMonthName, prevMonthYear);
    return [
      ...Array.from(
        { length: prevMonthDays - company.previousMonthDay + 1 },
        (_, index) => {
          const day = company.previousMonthDay! + index;
          return { day, label: `${prevMonthName.substring(0, 3)}-${day}` };
        },
      ),
      ...Array.from({ length: company.currentMonthDay }, (_, index) => {
        const day = index + 1;
        return { day, label: String(day) };
      }),
    ];
  }

  return Array.from({ length: getDaysInMonth(month, year) }, (_, index) => {
    const day = index + 1;
    return { day, label: String(day) };
  });
};

const GenerateAttendancePage: React.FC = () => {
  const router = useRouter();
  const today = new Date();
  const [attendanceId, setAttendanceId] = useState<string | null>(null);
  const [selectedBiodata, setSelectedBiodata] = useState<Biodata | null>(null);
  const [biodataSearchTerm, setBiodataSearchTerm] = useState("");
  const [biodataSearchResults, setBiodataSearchResults] = useState<Biodata[]>([]);
  const [showBiodataSearch, setShowBiodataSearch] = useState(false);
  const [clientCompanies, setClientCompanies] = useState<ClientCompany[]>([]);
  const [month, setMonth] = useState(MONTHS[today.getMonth()] || "January");
  const [year, setYear] = useState(today.getFullYear());
  const [groups, setGroups] = useState<GroupFormData[]>([createEmptyGroup()]);
  const [loading, setLoading] = useState(false);
  const [loadingBiodata, setLoadingBiodata] = useState(false);
  const [loadingExistingAttendance, setLoadingExistingAttendance] = useState(false);
  const [existingAttendanceList, setExistingAttendanceList] = useState<Attendance[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const years = Array.from({ length: 10 }, (_, index) => today.getFullYear() - 5 + index);

  useEffect(() => {
    fetchClientCompanies();
  }, []);

  useEffect(() => {
    const { id } = router.query;
    if (typeof id === "string") {
      setAttendanceId(id);
      loadAttendance(id);
    }
  }, [router.query]);

  useEffect(() => {
    setGroups((current) =>
      current.map((group) => {
        if (!group.clientCompanyId) {
          return group;
        }
        const company = clientCompanies.find((item) => String(item.id) === group.clientCompanyId);
        const dateRange = getDateRange(company, month, year);
        const uniqueDays = Array.from(new Set(dateRange.map(({ day }) => day))).sort((a, b) => a - b);
        const maxDays = uniqueDays.length;
        const normalizedDays =
          !group.days || Number(group.days) > maxDays ? String(maxDays) : group.days;
        const normalizedExtra =
          group.extraDuties && Number(group.extraDuties) > maxDays
            ? String(maxDays)
            : group.extraDuties;
        const dayLimit = Number(normalizedDays) || 0;
        const extraLimit = Number(normalizedExtra) || 0;
        return {
          ...group,
          days: normalizedDays,
          extraDuties: normalizedExtra,
          daysPresent: group.daysPresent
            .filter((day) => uniqueDays.includes(day))
            .slice(0, dayLimit),
          extraDutiesDays: group.extraDutiesDays
            .filter((day) => uniqueDays.includes(day))
            .slice(0, extraLimit),
        };
      }),
    );
  }, [month, year, clientCompanies]);

  useEffect(() => {
    if (!selectedBiodata?.id) {
      setExistingAttendanceList([]);
      return;
    }
    loadExistingAttendance(selectedBiodata.id);
  }, [selectedBiodata?.id, attendanceId]);

  const fetchClientCompanies = async () => {
    const response = await clientCompanyApi.getAll({ page: 1, limit: 1000 });
    setClientCompanies(response.data);
  };

  const loadExistingAttendance = async (biodataId: string) => {
    try {
      setLoadingExistingAttendance(true);
      const response = await attendanceApi.getAll({
        page: 1,
        limit: 1000,
        biodataId,
        sortBy: "createdAt",
        sortOrder: "desc",
      });
      const records = response.data.filter((attendance) =>
        attendanceId ? attendance.id !== attendanceId : true,
      );
      setExistingAttendanceList(records);
    } catch {
      setExistingAttendanceList([]);
    } finally {
      setLoadingExistingAttendance(false);
    }
  };

  const loadAttendance = async (id: string) => {
    try {
      setLoading(true);
      const attendance: Attendance = await attendanceApi.getById(id);
      const biodata = attendance.biodata || (await biodataApi.getById(attendance.biodataId));
      setSelectedBiodata(biodata);
      setBiodataSearchTerm(`${biodata.name} (${biodata.employeeId || biodata.aadharNumber})`);
      setMonth(attendance.month);
      setYear(attendance.year);
      setGroups(
        attendance.groups.map((group) => ({
          clientCompanyId: group.clientCompanyId,
          designation: group.designation,
          designationAmount: group.designationAmount,
          days: String(group.days || ""),
          extraDuties: String(group.extraDuties || ""),
          daysPresent: group.daysPresent || [],
          extraDutiesDays: group.extraDutiesDays || [],
        })),
      );
    } catch {
      setError("Failed to load attendance");
    } finally {
      setLoading(false);
    }
  };

  const searchBiodata = async (value: string) => {
    setBiodataSearchTerm(value);
    if (!value.trim()) {
      setBiodataSearchResults([]);
      setShowBiodataSearch(false);
      return;
    }

    try {
      setLoadingBiodata(true);
      const response = await biodataApi.getAll({ page: 1, limit: 20, search: value });
      setBiodataSearchResults(response.data);
      setShowBiodataSearch(true);
    } catch {
      setBiodataSearchResults([]);
      setShowBiodataSearch(true);
    } finally {
      setLoadingBiodata(false);
    }
  };

  const selectBiodata = (biodata: Biodata) => {
    setSelectedBiodata(biodata);
    setBiodataSearchTerm(`${biodata.name} (${biodata.employeeId || biodata.aadharNumber})`);
    setShowBiodataSearch(false);
    setBiodataSearchResults([]);
  };

  const updateGroup = (index: number, patch: Partial<GroupFormData>) => {
    setGroups((current) =>
      current.map((group, groupIndex) =>
        groupIndex === index ? { ...group, ...patch } : group,
      ),
    );
  };

  const handleCompanyChange = (index: number, clientCompanyId: string) => {
    const selectedCompany = clientCompanies.find((item) => String(item.id) === clientCompanyId);
    const dateRange = getDateRange(selectedCompany, month, year);
    const defaultDays = Array.from(new Set(dateRange.map(({ day }) => day))).length;
    updateGroup(index, {
      clientCompanyId,
      designation: "",
      designationAmount: "",
      days: clientCompanyId ? String(defaultDays) : "",
      daysPresent: [],
      extraDuties: "",
      extraDutiesDays: [],
    });
  };

  const handleDesignationChange = (index: number, designation: string) => {
    const group = groups[index];
    const company = clientCompanies.find((item) => String(item.id) === group?.clientCompanyId);
    const selectedDesignation = company?.designations.find((item) => item.designation === designation);
    updateGroup(index, {
      designation,
      designationAmount: selectedDesignation?.basicPay || "",
    });
  };

  const toggleDay = (index: number, field: "daysPresent" | "extraDutiesDays", day: number) => {
    const group = groups[index];
    const selected = group?.[field] || [];
    const company = clientCompanies.find((item) => String(item.id) === group?.clientCompanyId);
    const dateRange = getDateRange(company, month, year);
    const maxSelectableDays = Array.from(new Set(dateRange.map(({ day }) => day))).length;
    const configuredLimit = Number(field === "daysPresent" ? group?.days : group?.extraDuties);
    const selectionLimit =
      configuredLimit > 0 ? Math.min(configuredLimit, maxSelectableDays) : 0;
    const isAdding = !selected.includes(day);
    if (isAdding && selected.length >= selectionLimit) {
      return;
    }
    const next = selected.includes(day)
      ? selected.filter((item) => item !== day)
      : [...selected, day].sort((a, b) => a - b);
    updateGroup(index, {
      [field]: next,
    });
  };

  const setAllDays = (
    index: number,
    field: "daysPresent" | "extraDutiesDays",
    dateRange: Array<{ day: number; label: string }>,
    selectAll: boolean,
  ) => {
    const group = groups[index];
    const allDays = Array.from(new Set(dateRange.map(({ day }) => day))).sort((a, b) => a - b);
    const configuredLimit = Number(field === "daysPresent" ? group?.days : group?.extraDuties);
    const selectionLimit =
      configuredLimit > 0 ? Math.min(configuredLimit, allDays.length) : 0;
    const next = selectAll ? allDays.slice(0, selectionLimit) : [];
    updateGroup(index, {
      [field]: next,
    });
  };

  const getCompanyNames = (attendance: Attendance) => {
    const names = attendance.groups.map((group) => {
      const company = clientCompanies.find((item) => String(item.id) === String(group.clientCompanyId));
      return company?.clientCompanyName || String(group.clientCompanyId);
    });
    return Array.from(new Set(names)).join(", ");
  };

  const duplicateAttendance = existingAttendanceList.find(
    (attendance) => attendance.month === month && attendance.year === year,
  );
  const hasDuplicateAttendance = Boolean(duplicateAttendance);
  const hasInvalidGroupSetup = groups.some(
    (group) => !group.clientCompanyId || !group.designation,
  );
  const hasIncompleteDaySelection = groups.some((group) => {
    const company = clientCompanies.find((item) => String(item.id) === group.clientCompanyId);
    const dateRange = getDateRange(company, month, year);
    const uniqueDateDays = Array.from(new Set(dateRange.map(({ day }) => day)));
    const maxSelectableDays = uniqueDateDays.length;
    const presentLimit = Math.min(Number(group.days) || 0, maxSelectableDays);
    const extraLimit = Math.min(Number(group.extraDuties) || 0, maxSelectableDays);
    return (
      group.daysPresent.length !== presentLimit ||
      group.extraDutiesDays.length !== extraLimit
    );
  });
  const disableSaveButton =
    submitting ||
    hasDuplicateAttendance ||
    hasInvalidGroupSetup ||
    hasIncompleteDaySelection;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!selectedBiodata) {
      setError("Select biodata first");
      return;
    }

    if (hasDuplicateAttendance) {
      setError("For this biodata and month attendance already exists. No need to generate it again.");
      return;
    }

    if (hasInvalidGroupSetup) {
      setError("Fill client company and designation in every group");
      return;
    }

    if (hasIncompleteDaySelection) {
      setError("Select all configured Days and Extra Duties in every group before saving");
      return;
    }

    const payloadGroups: AttendanceGroup[] = groups.map((group) => ({
      clientCompanyId: group.clientCompanyId,
      designation: group.designation,
      designationAmount: group.designationAmount,
      days: group.daysPresent.length,
      extraDuties: group.extraDutiesDays.length,
      daysPresent: group.daysPresent,
      extraDutiesDays: group.extraDutiesDays,
    }));

    const data: CreateAttendanceDto = {
      biodataId: selectedBiodata.id,
      month,
      year,
      groups: payloadGroups,
      totalDays: payloadGroups.reduce((sum, group) => sum + (group.days || 0), 0),
      totalExtraDuties: payloadGroups.reduce((sum, group) => sum + (group.extraDuties || 0), 0),
    };

    try {
      setSubmitting(true);
      if (attendanceId) {
        await attendanceApi.update(attendanceId, data);
        setSuccess("Attendance updated successfully");
      } else {
        await attendanceApi.create(data);
        setSuccess("Attendance saved successfully");
      }
      router.push("/attendance-list");
    } catch {
      setError("Failed to save attendance");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <Header currentPage="attendance-list" />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-8">
            <button
              type="button"
              onClick={() => router.push("/attendance-list")}
              className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Attendance List
            </button>
            <div className="text-center sm:text-left">
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                {attendanceId ? "Edit Attendance" : "Generate Attendance"}
              </h1>
              <p className="mt-2 text-gray-600">
                {attendanceId ? "Update attendance record" : "Create attendance record for employees"}
              </p>
            </div>
          </div>

          {loading && (
            <div className="mb-4 rounded-md bg-blue-50 p-4">
              <p className="text-sm text-blue-800">Loading attendance data...</p>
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
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="relative md:col-span-3">
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Select Biodata <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <input
                    value={biodataSearchTerm}
                    onChange={(event) => searchBiodata(event.target.value)}
                    onFocus={() => {
                      if (biodataSearchTerm.trim() || biodataSearchResults.length > 0) {
                        setShowBiodataSearch(true);
                      }
                    }}
                    placeholder="Search employee by name, ID, or Aadhaar"
                    className="w-full rounded-md border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                  />
                </div>
                {showBiodataSearch && (
                  <div className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-md border border-gray-200 bg-white shadow-lg">
                    {loadingBiodata ? (
                      <div className="p-4 text-center text-sm text-gray-500">Searching...</div>
                    ) : biodataSearchResults.length === 0 ? (
                      <div className="p-4 text-center text-sm text-gray-500">No biodata found</div>
                    ) : (
                      biodataSearchResults.map((biodata) => (
                        <button
                          type="button"
                          key={biodata.id}
                          onMouseDown={() => selectBiodata(biodata)}
                          className="w-full border-b border-gray-100 px-4 py-2 text-left last:border-b-0 hover:bg-gray-50"
                        >
                          <div className="font-medium text-gray-900">{biodata.name}</div>
                          <div className="text-sm text-gray-500">
                            {biodata.employeeId ? `ID: ${biodata.employeeId} • ` : ""}
                            Aadhar: {biodata.aadharNumber}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
                {selectedBiodata && (
                  <div className="mt-4 flex flex-col items-start gap-3 rounded-lg bg-gray-50 p-4 sm:flex-row sm:items-center">
                    {selectedBiodata.photo ? (
                      <img
                        src={selectedBiodata.photo}
                        alt={selectedBiodata.name}
                        className="h-20 w-20 rounded-full border-2 border-gray-300 object-cover"
                      />
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-gray-300 bg-white text-2xl font-semibold text-gray-600">
                        {selectedBiodata.name?.charAt(0).toUpperCase() || "U"}
                      </div>
                    )}
                    <div>
                      <div className="text-sm font-medium text-gray-900">{selectedBiodata.name}</div>
                      <div className="text-sm text-gray-600">
                        {selectedBiodata.employeeId ? `ID: ${selectedBiodata.employeeId} • ` : ""}
                        Aadhar: {selectedBiodata.aadharNumber}
                      </div>
                    </div>
                  </div>
                )}
                {selectedBiodata && (
                  <div className="mt-4 rounded-lg border border-gray-200 bg-white">
                    <div className="border-b border-gray-200 px-4 py-3">
                      <h3 className="text-sm font-semibold text-gray-900">Already Added Attendance</h3>
                    </div>
                    {loadingExistingAttendance ? (
                      <div className="px-4 py-4 text-sm text-gray-500">Loading attendance records...</div>
                    ) : existingAttendanceList.length === 0 ? (
                      <div className="px-4 py-4 text-sm text-gray-500">No previous attendance found</div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="min-w-[780px] divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              {["Month", "Year", "Client Company", "Groups", "Days", "Extra Duties", "Created", "View"].map((heading) => (
                                <th key={heading} className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                                  {heading}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {existingAttendanceList.map((attendance) => (
                              <tr key={attendance.id}>
                                <td className="px-4 py-2 text-sm text-gray-700">{attendance.month}</td>
                                <td className="px-4 py-2 text-sm text-gray-700">{attendance.year}</td>
                                <td className="px-4 py-2 text-sm text-gray-700">{getCompanyNames(attendance) || "-"}</td>
                                <td className="px-4 py-2 text-sm text-gray-700">{attendance.groups.length}</td>
                                <td className="px-4 py-2 text-sm font-medium text-gray-900">
                                  {attendance.totalDays || attendance.groups.reduce((sum, group) => sum + (group.days || 0), 0)}
                                </td>
                                <td className="px-4 py-2 text-sm font-medium text-gray-900">
                                  {attendance.totalExtraDuties || attendance.groups.reduce((sum, group) => sum + (group.extraDuties || 0), 0)}
                                </td>
                                <td className="px-4 py-2 text-sm text-gray-700">{new Date(attendance.createdAt).toLocaleDateString()}</td>
                                <td className="px-4 py-2 text-sm text-gray-700">
                                  <a
                                    href={`/genrate-attendance?id=${attendance.id}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center text-blue-600 hover:text-blue-800"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </a>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Month <span className="text-red-500">*</span>
                </label>
                <select value={month} onChange={(event) => setMonth(event.target.value)} className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500">
                  {MONTHS.map((item) => <option key={item}>{item}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Year <span className="text-red-500">*</span>
                </label>
                <select value={year} onChange={(event) => setYear(Number(event.target.value))} className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500">
                  {years.map((item) => <option key={item}>{item}</option>)}
                </select>
              </div>
              {selectedBiodata && hasDuplicateAttendance && (
                <div className="md:col-span-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  For this biodata and month attendance already exists. No need to generate it again.
                </div>
              )}
            </div>

            <div>
              <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <label className="block text-sm font-medium text-gray-700">Groups</label>
                <button
                  type="button"
                  onClick={() => setGroups([...groups, createEmptyGroup()])}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 sm:w-auto"
                >
                  <Plus className="h-4 w-4" />
                  Add Group
                </button>
              </div>
              <div className="space-y-4">
              {groups.map((group, index) => {
                const company = clientCompanies.find((item) => String(item.id) === group.clientCompanyId);
                const dateRange = getDateRange(company, month, year);
                const uniqueDateDays = Array.from(new Set(dateRange.map(({ day }) => day))).sort((a, b) => a - b);
                const maxSelectableDays = uniqueDateDays.length;
                const presentLimit = Number(group.days) > 0 ? Math.min(Number(group.days), maxSelectableDays) : maxSelectableDays;
                const extraLimit =
                  Number(group.extraDuties) > 0 ? Math.min(Number(group.extraDuties), maxSelectableDays) : maxSelectableDays;
                const allPresentSelected =
                  presentLimit > 0 &&
                  group.daysPresent.length === presentLimit &&
                  group.daysPresent.every((day) => uniqueDateDays.includes(day));
                const allExtraSelected =
                  extraLimit > 0 &&
                  group.extraDutiesDays.length === extraLimit &&
                  group.extraDutiesDays.every((day) => uniqueDateDays.includes(day));
                return (
                  <section key={index} className="rounded-lg border border-gray-200 p-4">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <h2 className="text-sm font-medium text-gray-900">Group {index + 1}</h2>
                      {groups.length > 1 && (
                        <button type="button" onClick={() => setGroups(groups.filter((_, itemIndex) => itemIndex !== index))} className="text-red-600 hover:text-red-700">
                          <X className="h-5 w-5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Client Company <span className="text-red-500">*</span>
                        </label>
                        <select value={group.clientCompanyId} onChange={(event) => handleCompanyChange(index, event.target.value)} className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500">
                        <option value="">Client company</option>
                        {clientCompanies.map((item) => (
                          <option key={item.id} value={item.id}>{item.clientCompanyName}</option>
                        ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          Designation <span className="text-red-500">*</span>
                        </label>
                        <select value={group.designation} onChange={(event) => handleDesignationChange(index, event.target.value)} className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500">
                        <option value="">Designation</option>
                        {company?.designations.map((item) => (
                          <option key={item.designation} value={item.designation}>{item.designation}</option>
                        ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-1 gap-4 md:col-span-2 md:grid-cols-2">
                      {/* <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">Designation Amount</label>
                        <input value={group.designationAmount} readOnly placeholder="Designation amount" className="w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-700" />
                      </div> */}
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">Days</label>
                        <input
                          type="number"
                          value={group.days}
                          onChange={(event) => {
                            const rawValue = event.target.value;
                            if (rawValue === "") {
                              updateGroup(index, { days: "", daysPresent: [] });
                              return;
                            }
                            const numericValue = Math.max(0, Math.min(Number(rawValue) || 0, maxSelectableDays));
                            const nextDays = String(numericValue);
                            updateGroup(index, {
                              days: nextDays,
                              daysPresent: group.daysPresent.slice(0, numericValue),
                            });
                          }}
                          placeholder="Days"
                          min="0"
                          max={maxSelectableDays}
                          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700">Extra Duties</label>
                        <input
                          type="number"
                          value={group.extraDuties}
                          onChange={(event) => {
                            const rawValue = event.target.value;
                            if (rawValue === "") {
                              updateGroup(index, { extraDuties: "", extraDutiesDays: [] });
                              return;
                            }
                            const numericValue = Math.max(0, Math.min(Number(rawValue) || 0, maxSelectableDays));
                            const nextExtraDuties = String(numericValue);
                            updateGroup(index, {
                              extraDuties: nextExtraDuties,
                              extraDutiesDays: group.extraDutiesDays.slice(0, numericValue),
                            });
                          }}
                          placeholder="Extra duties"
                          min="0"
                          max={maxSelectableDays}
                          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        />
                      </div>
                      </div>
                    </div>

                    {!group.clientCompanyId ? (
                      null
                    ) : (
                      <>
                        <div className="mt-4">
                          <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm font-medium text-gray-700">Days Present</p>
                            <button type="button" onClick={() => setAllDays(index, "daysPresent", dateRange, !allPresentSelected)} className="w-full rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700 sm:w-auto">
                              {allPresentSelected ? "Clear All" : "Select All"}
                            </button>
                          </div>
                          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
                            {dateRange.map(({ day, label }) => (
                              <button
                                type="button"
                                key={`present-${label}`}
                                onClick={() => toggleDay(index, "daysPresent", day)}
                                className={`rounded-md border px-2 py-1 text-sm ${group.daysPresent.includes(day) ? "border-blue-600 bg-blue-600 text-white" : "border-gray-300 text-gray-700"}`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="mt-4">
                          <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm font-medium text-gray-700">Extra Duty Dates</p>
                            <button type="button" onClick={() => setAllDays(index, "extraDutiesDays", dateRange, !allExtraSelected)} className="w-full rounded-md bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700 sm:w-auto">
                              {allExtraSelected ? "Clear All" : "Select All"}
                            </button>
                          </div>
                          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
                            {dateRange.map(({ day, label }) => (
                              <button
                                type="button"
                                key={`extra-${label}`}
                                onClick={() => toggleDay(index, "extraDutiesDays", day)}
                                className={`rounded-md border px-2 py-1 text-sm ${group.extraDutiesDays.includes(day) ? "border-emerald-600 bg-emerald-600 text-white" : "border-gray-300 text-gray-700"}`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </section>
                );
              })}
              </div>
            </div>

            <div className="flex justify-end border-t border-gray-200 px-4 py-4 sm:px-6">
              <button disabled={disableSaveButton} className="w-full rounded-md bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 sm:w-auto">
                {submitting ? "Saving..." : attendanceId ? "Update Attendance" : "Save Attendance"}
              </button>
            </div>
            </div>
          </form>
        </main>
      </div>
    </ProtectedRoute>
  );
};

export default GenerateAttendancePage;
