import React, { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { ProtectedRoute } from "../components/AuthGuard";
import Header from "../components/Header";
import { useAuth } from "../context/auth-context";
import { userApi, type QueryUserDto } from "../utils/user-api";
import { companyApi } from "../utils/company-api";
import type { User } from "../types/user";

const UserListPage: React.FC = () => {
  const { user } = useAuth();
  const [userList, setUserList] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedUserForDelete, setSelectedUserForDelete] = useState<User | null>(null);
  const [editValues, setEditValues] = useState<{
    area: string;
    companyRole: string;
  }>({ area: "", companyRole: "" });
  const [areas, setAreas] = useState<string[]>([]);
  const [loadingAreas, setLoadingAreas] = useState(false);

  const limit = 10;
  const isAdmin = user?.role?.id === "1";
  const isAuthenticated = user !== null;

  const fetchUsers = async (page: number = 1) => {
    try {
      setLoading(true);
      setError(null);

      const query: QueryUserDto = {
        page,
        limit,
        sort: JSON.stringify([{ orderBy: "createdAt", order: "desc" }]),
      };

      const response = await userApi.getAll(query);
      setUserList(response.data);
      setCurrentPage(page);
    } catch (err) {
      setError("Failed to fetch users");
      console.error("Error fetching users:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Fetch areas when modal opens
  useEffect(() => {
    const fetchAreas = async () => {
      if (showEditModal) {
        try {
          setLoadingAreas(true);
          const areasList = await companyApi.getAreas();
          setAreas(areasList);
        } catch (error) {
          console.error("Failed to fetch areas:", error);
        } finally {
          setLoadingAreas(false);
        }
      }
    };

    fetchAreas();
  }, [showEditModal]);

  const handlePageChange = (page: number) => {
    fetchUsers(page);
  };

  const handleApprove = async (userId: string) => {
    try {
      setProcessingId(userId);
      await userApi.approve(userId);
      await fetchUsers(currentPage);
    } catch (err) {
      setError("Failed to approve user");
      console.error("Error approving user:", err);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (userId: string) => {
    try {
      setProcessingId(userId);
      await userApi.reject(userId);
      await fetchUsers(currentPage);
    } catch (err) {
      setError("Failed to reject user");
      console.error("Error rejecting user:", err);
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = (userItem: User) => {
    setSelectedUserForDelete(userItem);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!selectedUserForDelete) return;

    try {
      setProcessingId(selectedUserForDelete.id.toString());
      await userApi.delete(selectedUserForDelete.id.toString());
      await fetchUsers(currentPage);
      setShowDeleteConfirm(false);
      setSelectedUserForDelete(null);
    } catch (err) {
      setError("Failed to delete user");
      console.error("Error deleting user:", err);
    } finally {
      setProcessingId(null);
    }
  };

  const handleOpenEditModal = (userItem: User) => {
    setSelectedUser(userItem);
    setEditValues({
      area: userItem.area || "",
      companyRole: userItem.companyRole || "user",
    });
    setShowEditModal(true);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setSelectedUser(null);
    setEditValues({ area: "", companyRole: "" });
  };

  const handleUpdateUser = async () => {
    if (!selectedUser) return;

    try {
      setProcessingId(selectedUser.id.toString());
      const updateData: { area?: string | null; companyRole?: string } = {
        area: editValues.area || null,
        companyRole: editValues.companyRole || "user",
      };

      await userApi.update(selectedUser.id.toString(), updateData);
      await fetchUsers(currentPage);
      handleCloseEditModal();
    } catch (err) {
      setError("Failed to update user");
      console.error("Error updating user:", err);
    } finally {
      setProcessingId(null);
    }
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
            You don't have permission to access this page. Only administrators
            can manage user accounts.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <Header currentPage="users" />

        <main className="mx-auto max-w-7xl px-0 py-6 sm:px-6 lg:px-8">
          <div className="px-0 py-6 sm:px-4">
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-bold text-gray-900">
                User Management
              </h1>
              <p className="mt-2 text-gray-600">
                Manage user accounts and approve/reject user registrations.
              </p>
            </div>

            {/* Search Bar - Note: Backend search needs to be implemented */}
            {/* <div className="mb-6">
              <form onSubmit={handleSearch} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Search by email, first name, or last name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="flex-1 rounded-md border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="rounded-md bg-indigo-600 px-6 py-2 text-white hover:bg-indigo-700"
                >
                  Search
                </button>
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      fetchUsers(1, '');
                    }}
                    className="rounded-md bg-gray-600 px-6 py-2 text-white hover:bg-gray-700"
                  >
                    Clear
                  </button>
                )}
              </form>
            </div> */}

            {/* Error Message */}
            {error && (
              <div className="mb-4 rounded-md bg-red-50 p-4">
                <div className="text-sm text-red-700">{error}</div>
              </div>
            )}

            {/* Users Table */}
            <div className="mt-8 rounded-lg bg-white shadow">
              <div className="overflow-x-auto">
                {loading ? (
                  <div className="p-8 text-center text-gray-500">
                    Loading users...
                  </div>
                ) : userList.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    No users found
                  </div>
                ) : (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Email
                        </th>
                        {/* <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Role
                        </th> */}
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Area
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Role
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Approval Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Created At
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white">
                      {userList.map((userItem) => (
                        <tr key={userItem.id} className="hover:bg-gray-50">
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                            {userItem.firstName} {userItem.lastName}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                            {userItem.email || "N/A"}
                          </td>
                          {/* <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                            {userItem.role?.id === "1" ? 'Admin' : 'User'}
                          </td> */}
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                            {userItem.area || "N/A"}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900 capitalize">
                            {userItem.companyRole || "-"} {userItem?.role?.id === "1" && "(Admin)"}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                            <span
                              className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                userItem.approve
                                  ? "bg-green-100 text-green-800"
                                  : "bg-yellow-100 text-yellow-800"
                              }`}
                            >
                              {userItem.approve ? "Approved" : "Pending"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                            {userItem.createdAt
                              ? new Date(
                                  userItem.createdAt
                                ).toLocaleDateString()
                              : "N/A"}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm font-medium">
                            <div className="flex gap-2">
                              {userItem?.role?.id !== "1" && (
                                <button
                                  onClick={() => handleOpenEditModal(userItem)}
                                  disabled={
                                    processingId === userItem.id.toString() ||
                                    showEditModal
                                  }
                                  className="rounded-md bg-blue-600 px-3 py-1 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                  title="Edit area and company role"
                                >
                                  Edit
                                </button>
                              )}
                              <button
                                onClick={() =>
                                  handleApprove(userItem.id.toString())
                                }
                                disabled={
                                  processingId === userItem.id.toString() ||
                                  userItem.approve
                                }
                                className="rounded-md bg-green-600 px-3 py-1 text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {processingId === userItem.id.toString()
                                  ? "Processing..."
                                  : "Approve"}
                              </button>
                              <button
                                onClick={() =>
                                  handleReject(userItem.id.toString())
                                }
                                disabled={
                                  processingId === userItem.id.toString() ||
                                  !userItem.approve
                                }
                                className="rounded-md bg-red-600 px-3 py-1 text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {processingId === userItem.id.toString()
                                  ? "Processing..."
                                  : "Reject"}
                              </button>
                              {userItem?.role?.id !== "1" && (
                                <button
                                  onClick={() => handleDelete(userItem)}
                                  disabled={
                                    processingId === userItem.id.toString()
                                  }
                                  className="rounded-md bg-red-600 p-1.5 text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                                  title="Delete user"
                                >
                                  <Trash2 size={16} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Pagination */}
              {(currentPage > 1 || userList.length === limit) && (
                <div className="border-t border-gray-200 bg-white px-4 py-3 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-1 justify-between sm:hidden">
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={userList.length < limit}
                        className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                    <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm text-gray-700">
                          Page{" "}
                          <span className="font-medium">{currentPage}</span>
                          {userList.length > 0 && (
                            <>
                              {" "}
                              (Showing{" "}
                              <span className="font-medium">
                                {(currentPage - 1) * limit + 1}
                              </span>{" "}
                              to{" "}
                              <span className="font-medium">
                                {(currentPage - 1) * limit + userList.length}
                              </span>
                              )
                            </>
                          )}
                        </p>
                      </div>
                      <div>
                        <nav
                          className="isolate inline-flex -space-x-px rounded-md shadow-sm"
                          aria-label="Pagination"
                        >
                          <button
                            onClick={() => handlePageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                            className="relative inline-flex items-center rounded-l-md border border-gray-300 bg-white px-2 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Previous
                          </button>
                          <span className="relative inline-flex items-center border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700">
                            Page {currentPage}
                          </span>
                          <button
                            onClick={() => handlePageChange(currentPage + 1)}
                            disabled={userList.length < limit}
                            className="relative inline-flex items-center rounded-r-md border border-gray-300 bg-white px-2 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Next
                          </button>
                        </nav>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Edit Modal */}
        {showEditModal && selectedUser && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex min-h-screen items-center justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
              <div
                className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
                onClick={handleCloseEditModal}
              ></div>
              <div className="inline-block transform overflow-hidden rounded-lg bg-white text-left align-bottom shadow-xl transition-all w-full sm:my-8 sm:w-full sm:max-w-lg sm:align-middle">
                <div className="bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-medium text-gray-900">
                      Edit User - {selectedUser.firstName}{" "}
                      {selectedUser.lastName}
                    </h3>
                    <button
                      onClick={handleCloseEditModal}
                      className="text-gray-400 hover:text-gray-600"
                      disabled={processingId === selectedUser.id.toString()}
                    >
                      <span className="text-2xl">×</span>
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="area"
                        className="mb-1 block text-sm font-medium text-gray-700"
                      >
                        Area
                      </label>
                      <select
                        id="area"
                        value={editValues.area}
                        onChange={(e) =>
                          setEditValues({ ...editValues, area: e.target.value })
                        }
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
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
                    </div>

                    <div>
                      <label
                        htmlFor="companyRole"
                        className="mb-1 block text-sm font-medium text-gray-700"
                      >
                        Role
                      </label>
                      <select
                        id="companyRole"
                        value={editValues.companyRole}
                        onChange={(e) =>
                          setEditValues({
                            ...editValues,
                            companyRole: e.target.value,
                          })
                        }
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                      >
                        <option value="user">User</option>
                        <option value="assistant">Assistant</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={handleCloseEditModal}
                      disabled={processingId === selectedUser.id.toString()}
                      className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleUpdateUser}
                      disabled={processingId === selectedUser.id.toString()}
                      className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
                    >
                      {processingId === selectedUser.id.toString()
                        ? "Saving..."
                        : "Save"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && selectedUserForDelete && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex min-h-screen items-center justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
              <div
                className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
                onClick={() => setShowDeleteConfirm(false)}
              ></div>
              <div className="inline-block transform overflow-hidden rounded-lg bg-white text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:align-middle">
                <div className="bg-white px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mt-3 text-center sm:mt-0 sm:text-left">
                      <h3 className="text-lg font-medium leading-6 text-gray-900">
                        Delete User
                      </h3>
                      <div className="mt-2">
                        <p className="text-sm text-gray-500">
                          Are you sure you want to delete{" "}
                          <span className="font-semibold">
                            {selectedUserForDelete.firstName}{" "}
                            {selectedUserForDelete.lastName}
                          </span>
                          ? This action cannot be undone.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                  <button
                    type="button"
                    onClick={confirmDelete}
                    disabled={
                      processingId === selectedUserForDelete.id.toString()
                    }
                    className="inline-flex w-full justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    {processingId === selectedUserForDelete.id.toString()
                      ? "Deleting..."
                      : "Delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="mt-3 inline-flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:ml-3 sm:mt-0 sm:w-auto sm:text-sm"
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
};

export default UserListPage;
