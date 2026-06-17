import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  Search,
  Plus,
  X,
  Building2,
  ChevronUp,
} from "lucide-react";
import { ProtectedRoute } from "../components/AuthGuard";
import Header from "../components/Header";
import { useAuth } from "../context/auth-context";
import type { ClientCompany } from "../types/client-company";
import type { User, UserClientCompanySelection } from "../types/user";
import { clientCompanyApi } from "../utils/client-company-api";
import { userApi } from "../utils/user-api";

type SelectionType = "month" | "days";

interface SelectedUserItem {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
}

type SelectedByCompany = Record<string, SelectedUserItem[]>;

interface TooltipMessage {
  type: "success" | "error";
  text: string;
}

const getUserDisplayName = (
  user: Pick<User, "firstName" | "lastName" | "email">,
) =>
  `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
  user.email ||
  "Unknown User";

const normalizeCompanyId = (id: string | number) => String(id);
const getSelectionCompanyId = (entry: UserClientCompanySelection): string =>
  String(
    typeof entry.clientCompany === "object"
      ? (entry.clientCompany as { id?: string | number; _id?: string | number })
          ?.id ??
          (entry.clientCompany as { id?: string | number; _id?: string | number })
            ?._id ??
          ""
      : (entry.clientCompany as unknown as string),
  );

const buildCompanySelectionById = (
  companyList: ClientCompany[],
): Record<string, SelectionType> =>
  companyList.reduce<Record<string, SelectionType>>((acc, company) => {
    const companyId = normalizeCompanyId(company.id);
    acc[companyId] = company.attendanceSelectionType || "month";
    return acc;
  }, {});

const ClientCompanyAttendanceUsersPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const isAdmin = user?.role?.id === "1";

  const [companies, setCompanies] = useState<ClientCompany[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedByCompany, setSelectedByCompany] = useState<SelectedByCompany>(
    {},
  );
  const [companySelectionById, setCompanySelectionById] = useState<
    Record<string, SelectionType>
  >({});
  const [expandedCompanyIds, setExpandedCompanyIds] = useState<string[]>([]);
  const [searchTerms, setSearchTerms] = useState<Record<string, string>>({});
  const [searchResults, setSearchResults] = useState<Record<string, User[]>>(
    {},
  );
  const [searchLoading, setSearchLoading] = useState<Record<string, boolean>>(
    {},
  );
  const [savingByCompany, setSavingByCompany] = useState<
    Record<string, boolean>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tooltipMessage, setTooltipMessage] = useState<TooltipMessage | null>(
    null,
  );

  const searchTimeoutsRef = useRef<
    Record<string, ReturnType<typeof setTimeout>>
  >({});

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [companyRes, usersRes] = await Promise.all([
        clientCompanyApi.getAll({
          page: 1,
          limit: 1000,
          sortBy: "createdAt",
          sortOrder: "desc",
        }),
        fetchAllUsers(),
      ]);

      setCompanies(companyRes.data);
      setAllUsers(usersRes);
      setSelectedByCompany(buildSelectedByCompany(usersRes));
      setCompanySelectionById(buildCompanySelectionById(companyRes.data));
    } catch (err) {
      console.error("Failed to load attendance users data:", err);
      setError("Failed to load client companies or users.");
    } finally {
      setLoading(false);
    }
  };

  const fetchAllUsers = async (): Promise<User[]> => {
    let page = 1;
    const limit = 50;
    let hasNextPage = true;
    const users: User[] = [];

    while (hasNextPage) {
      const response = await userApi.getAll({
        page,
        limit,
        sort: JSON.stringify([{ orderBy: "createdAt", order: "desc" }]),
      });

      users.push(...response.data);
      hasNextPage = response.hasNextPage;
      page += 1;
    }

    return users;
  };

  const buildSelectedByCompany = (users: User[]): SelectedByCompany => {
    const nextState: SelectedByCompany = {};

    users.forEach((userItem) => {
      (userItem.clientCompanies || []).forEach((entry) => {
        const normalizedCompanyId = getSelectionCompanyId(entry);
        if (!normalizedCompanyId) {
          return;
        }
        const companyUsers =
          nextState[normalizedCompanyId] ??
          (nextState[normalizedCompanyId] = []);
        companyUsers.push({

          userId: String(userItem.id),
          firstName: userItem.firstName || "",
          lastName: userItem.lastName || "",
          email: userItem.email || "",
        });
      });
    });

    return nextState;
  };

  useEffect(() => {
    void loadInitialData();

    return () => {
      Object.values(searchTimeoutsRef.current).forEach((timeoutId) => {
        clearTimeout(timeoutId);
      });
    };
  }, []);

  useEffect(() => {
    if (!tooltipMessage) {
      return;
    }

    const timeout = setTimeout(() => {
      setTooltipMessage(null);
    }, 2500);

    return () => clearTimeout(timeout);
  }, [tooltipMessage]);

  const toggleExpand = (companyId: string) => {
    setExpandedCompanyIds((prev) =>
      prev.includes(companyId)
        ? prev.filter((id) => id !== companyId)
        : [...prev, companyId],
    );
  };

  const handleUserSearch = (companyId: string, keyword: string) => {
    setSearchTerms((prev) => ({ ...prev, [companyId]: keyword }));

    if (searchTimeoutsRef.current[companyId]) {
      clearTimeout(searchTimeoutsRef.current[companyId]);
    }

    if (!keyword.trim()) {
      setSearchResults((prev) => ({ ...prev, [companyId]: [] }));
      return;
    }

    searchTimeoutsRef.current[companyId] = setTimeout(async () => {
      try {
        setSearchLoading((prev) => ({ ...prev, [companyId]: true }));

        const response = await userApi.getAll({
          page: 1,
          limit: 20,
          search: keyword.trim(),
          sort: JSON.stringify([{ orderBy: "createdAt", order: "desc" }]),
        });

        setSearchResults((prev) => ({ ...prev, [companyId]: response.data }));
      } catch (err) {
        console.error("User search failed:", err);
      } finally {
        setSearchLoading((prev) => ({ ...prev, [companyId]: false }));
      }
    }, 300);
  };

  const handleSelectUser = (companyId: string, userItem: User) => {
    setSelectedByCompany((prev) => {
      const existing = prev[companyId] || [];
      const selectedUser: SelectedUserItem = {
        userId: String(userItem.id),
        firstName: userItem.firstName || "",
        lastName: userItem.lastName || "",
        email: userItem.email || "",
      };
      const alreadyAdded = existing.some(
        (entry) => entry.userId === selectedUser.userId,
      );
      if (alreadyAdded) {
        return prev;
      }

      return {
        ...prev,
        [companyId]: [...existing, selectedUser],
      };
    });
  };

  const handleRemoveUser = (companyId: string, userId: string) => {
    setSelectedByCompany((prev) => ({
      ...prev,
      [companyId]: (prev[companyId] || []).filter(
        (entry) => entry.userId !== userId,
      ),
    }));
  };

  const handleSelectionTypeChange = (
    companyId: string,
    selectionType: SelectionType,
  ) => {
    setCompanySelectionById((prev) => ({
      ...prev,
      [companyId]: selectionType,
    }));
  };

  const handleSaveCompanyUsers = async (companyId: string) => {
    try {
      setSavingByCompany((prev) => ({ ...prev, [companyId]: true }));

      const currentlySelected = selectedByCompany[companyId] || [];
      const companySelectionType = companySelectionById[companyId] || "month";
      await clientCompanyApi.update(companyId, {
        attendanceSelectionType: companySelectionType,
      });
      const previouslyAssignedUserIds = allUsers
        .filter((userItem) =>
          (userItem.clientCompanies || []).some(
            (entry) => getSelectionCompanyId(entry) === companyId,
          ),
        )
        .map((userItem) => String(userItem.id));

      const affectedUserIds = Array.from(
        new Set([
          ...previouslyAssignedUserIds,
          ...currentlySelected.map((entry) => entry.userId),
        ]),
      );

      await Promise.all(
        affectedUserIds.map(async (userId) => {
          const existingUser = allUsers.find(
            (userItem) => String(userItem.id) === userId,
          );
          if (!existingUser) {
            return;
          }

          const existingAssignments = (
            existingUser.clientCompanies || []
          ).filter((entry) => getSelectionCompanyId(entry) !== companyId);

          const normalizedExistingAssignments: UserClientCompanySelection[] =
            existingAssignments.reduce<UserClientCompanySelection[]>(
              (accumulator, entry) => {
                const normalizedId = getSelectionCompanyId(entry);
                if (!normalizedId) {
                  return accumulator;
                }

                accumulator.push({
                  clientCompany: { id: normalizedId },
                });
                return accumulator;
              },
              [],
            );

          const isSelected = currentlySelected.some(
            (entry) => entry.userId === userId,
          );
          const nextAssignments: UserClientCompanySelection[] =
            isSelected
              ? [
                  ...normalizedExistingAssignments,
                  {
                    clientCompany: { id: companyId },
                  },
                ]
              : normalizedExistingAssignments;

          await userApi.update(userId, {
            clientCompanies: nextAssignments,
          });
        }),
      );

      const refreshedUsers = await fetchAllUsers();
      const refreshedCompanies = await clientCompanyApi.getAll({
        page: 1,
        limit: 1000,
        sortBy: "createdAt",
        sortOrder: "desc",
      });
      setAllUsers(refreshedUsers);
      setCompanies(refreshedCompanies.data);
      setSelectedByCompany(buildSelectedByCompany(refreshedUsers));
      setCompanySelectionById(buildCompanySelectionById(refreshedCompanies.data));
      setTooltipMessage({
        type: "success",
        text: "Client company attendance users saved successfully.",
      });
    } catch (err) {
      console.error("Failed to save client company attendance users:", err);
      setTooltipMessage({
        type: "error",
        text: "Failed to save users. Please try again.",
      });
    } finally {
      setSavingByCompany((prev) => ({ ...prev, [companyId]: false }));
    }
  };

  const sortedCompanies = useMemo(
    () =>
      [...companies].sort((a, b) =>
        String(a.clientCompanyName).localeCompare(String(b.clientCompanyName)),
      ),
    [companies],
  );

  const initialSelectedByCompany = useMemo(
    () => buildSelectedByCompany(allUsers),
    [allUsers],
  );

  const hasCompanyChanges = (companyId: string) => {
    const toComparable = (items: SelectedUserItem[]) =>
      items.map((item) => item.userId).sort((a, b) => a.localeCompare(b));

    const current = toComparable(selectedByCompany[companyId] || []);
    const initial = toComparable(initialSelectedByCompany[companyId] || []);
    const currentSelectionType = companySelectionById[companyId] || "month";
    const initialSelectionType =
      companies.find((company) => normalizeCompanyId(company.id) === companyId)
        ?.attendanceSelectionType || "month";

    if (current.length !== initial.length) {
      return true;
    }

    if (current.some((entry, index) => entry !== initial[index])) {
      return true;
    }

    return currentSelectionType !== initialSelectionType;
  };

  if (isAuthenticated && !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="w-full max-w-md rounded-lg bg-white p-6 text-center shadow-md">
          <div className="mb-4 text-6xl text-red-500">🚫</div>
          <h1 className="mb-2 text-2xl font-bold text-gray-900">
            Access Denied
          </h1>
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
        {tooltipMessage && (
          <div className="fixed bottom-4 right-4 z-[100]">
            <div
              className={`rounded-md px-4 py-2 text-sm font-medium shadow-lg ${
                tooltipMessage.type === "success"
                  ? "border border-green-200 bg-green-50 text-green-800"
                  : "border border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {tooltipMessage.text}
            </div>
          </div>
        )}
        <Header currentPage="client-company-attendance-users" />

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-6 rounded-lg bg-white p-5 shadow">
            <h1 className="text-2xl font-bold text-gray-900">
              Client Company Attendance Users
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Expand a client company, search users, select users, and choose
              Month or Days for the whole client company.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="rounded-lg bg-white shadow">
            <div className="border-b border-gray-200 px-4 py-3">
              <h2 className="font-semibold uppercase tracking-wide text-gray-700">
                Client Companies
              </h2>
            </div>

            {loading ? (
              <div className="p-8 text-center text-gray-500">Loading...</div>
            ) : sortedCompanies.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                No client companies found.
              </div>
            ) : (
              <div className="divide-y divide-gray-200 space-y-3">
                {sortedCompanies.map((company) => {
                  const companyId = normalizeCompanyId(company.id);
                  const isExpanded = expandedCompanyIds.includes(companyId);
                  const hasChanges = hasCompanyChanges(companyId);
                  const usersForCompany = selectedByCompany[companyId] || [];
                  const companySelectionType: SelectionType =
                    companySelectionById[companyId] ||
                    company.attendanceSelectionType ||
                    "month";
                  const currentResults = searchResults[companyId] || [];
                  const selectedUserIds = new Set(
                    usersForCompany.map((entry) => entry.userId),
                  );

                  return (
                    <div key={companyId} className="bg-white">
                      {/* <button
                        type="button"
                        onClick={() => toggleExpand(companyId)}
                        className="flex w-full items-center justify-between px-4 py-4 text-left hover:bg-gray-50"
                      >
                        <div className="flex items-center gap-2">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-gray-600" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-gray-600" />
                          )}
                          <span className="font-medium text-gray-900">
                            {company.clientCompanyName}
                          </span>
                        </div>
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                          {usersForCompany.length} users
                        </span>
                      </button> */}

                      <div
                        className="flex cursor-pointer items-start justify-between border-b bg-gray-50 px-3 py-3 md:items-center md:px-4"
                        onClick={() => toggleExpand(companyId)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded border border-gray-200 bg-white text-gray-400">
                            <Building2 className="h-4 w-4" />
                          </div>
                          <div>
                            <h3 className="text-base font-semibold text-gray-900">
                              {company.clientCompanyName}
                            </h3>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                            {usersForCompany.length} users
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-gray-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-gray-400" />
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="border-t border-gray-100 bg-gray-50 px-4 py-4">
                          <div className="relative mb-4">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                              type="text"
                              value={searchTerms[companyId] || ""}
                              onChange={(e) =>
                                handleUserSearch(companyId, e.target.value)
                              }
                              placeholder="Search users by name, email, or phone..."
                              className="w-full rounded-md border border-gray-300 bg-white py-2 pl-9 pr-3 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </div>

                          {(searchLoading[companyId] ||
                            currentResults.length > 0) && (
                            <div className="mb-4 max-h-56 overflow-y-auto rounded-md border border-gray-200 bg-white">
                              {searchLoading[companyId] ? (
                                <div className="px-3 py-3 text-gray-500">
                                  Searching users...
                                </div>
                              ) : (
                                currentResults.map((resultUser) => {
                                  const resultUserId = String(resultUser.id);
                                  const alreadySelected =
                                    selectedUserIds.has(resultUserId);
                                  return (
                                    <div
                                      key={resultUserId}
                                      className="flex items-center justify-between border-b border-gray-100 px-3 py-2 last:border-b-0"
                                    >
                                      <div>
                                        <div className="font-medium text-gray-900">
                                          {getUserDisplayName(resultUser)}
                                        </div>
                                        <div className="text-gray-500">
                                          {resultUser.email || "No email"}
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        disabled={alreadySelected}
                                        onClick={() =>
                                          handleSelectUser(
                                            companyId,
                                            resultUser,
                                          )
                                        }
                                        className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1.5 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                                      >
                                        <Plus className="h-3.5 w-3.5" />
                                        {alreadySelected ? "Added" : "Add"}
                                      </button>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          )}

                          <div className="rounded-md border border-gray-200 bg-white">
                            <div className="border-b border-gray-100 px-3 py-2">
                              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <div className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                                  Selected Users
                                </div>
                                <div className="inline-flex rounded-md border border-gray-300 bg-white p-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSelectionTypeChange(
                                        companyId,
                                        "month",
                                      )
                                    }
                                    className={`rounded px-3 py-1.5 font-medium transition-colors ${
                                      companySelectionType === "month"
                                        ? "bg-blue-600 text-white"
                                        : "text-gray-700 hover:bg-gray-100"
                                    }`}
                                  >
                                    Month
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSelectionTypeChange(
                                        companyId,
                                        "days",
                                      )
                                    }
                                    className={`rounded px-3 py-1.5 font-medium transition-colors ${
                                      companySelectionType === "days"
                                        ? "bg-blue-600 text-white"
                                        : "text-gray-700 hover:bg-gray-100"
                                    }`}
                                  >
                                    Days
                                  </button>
                                </div>
                              </div>
                            </div>

                            {usersForCompany.length === 0 ? (
                              <div className="px-3 py-4 text-gray-500">
                                No users selected.
                              </div>
                            ) : (
                              usersForCompany.map((selectedUser) => (
                                <div
                                  key={selectedUser.userId}
                                  className="border-b border-gray-100 px-3 py-3 last:border-b-0 w-full"
                                >
                                  <div className="mb-2 flex items-start justify-between gap-3">
                                    <div className="w-full">
                                      <div className="font-medium text-gray-900">
                                        {`${selectedUser.firstName} ${selectedUser.lastName}`.trim() ||
                                          selectedUser.email ||
                                          "User"}
                                      </div>
                                      <div className="text-xs text-gray-500">
                                        {selectedUser.email || "No email"}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveUser(
                                          companyId,
                                          selectedUser.userId,
                                        )
                                      }
                                      className="rounded-md p-1 text-gray-400 hover:bg-red-50 hover:text-red-600 my-auto"
                                      title="Remove user"
                                    >
                                      <X className="h-6 w-6" />
                                    </button>
                                  </div>

                                </div>
                              ))
                            )}
                          </div>

                          <div className="mt-4 flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                void handleSaveCompanyUsers(companyId)
                              }
                              disabled={
                                savingByCompany[companyId] || !hasChanges
                              }
                              className="w-full sm:w-auto rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {savingByCompany[companyId]
                                ? "Saving..."
                                : hasChanges
                                  ? "Save Users"
                                  : "No Changes"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
};

export default ClientCompanyAttendanceUsersPage;
