import React, { useCallback, useEffect, useState } from "react";
import { Search, User, Clock, Info, Building2, X, ChevronDown, ListFilter, Trash2, AlertTriangle, Eye } from "lucide-react";
import Header from "../components/Header";
import { ProtectedRoute } from "../components/AuthGuard";
import { useAuth } from "../context/auth-context";
import { activityLogApi, ActivityLog } from "../utils/activity-log-api";
import { clientCompanyApi } from "../utils/client-company-api";

const AdminActivityLogPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = String(user?.role?.id || "") === "1";

  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("all");
  const [companies, setCompanies] = useState<any[]>([]);
  
  const [showCleanupModal, setShowCleanupModal] = useState(false);
  const [cleanupMonth, setCleanupMonth] = useState(new Date().getMonth() + 1);
  const [cleanupYear, setCleanupYear] = useState(new Date().getFullYear());
  const [isCleaning, setIsCleaning] = useState(false);
  
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const openDetails = (log: ActivityLog) => {
    setSelectedLog(log);
    setShowDetailsModal(true);
  };

  const handleCleanup = async () => {
    if (!window.confirm(`Are you sure you want to delete all logs for ${cleanupMonth}/${cleanupYear}? This cannot be undone.`)) {
      return;
    }
    
    setIsCleaning(true);
    try {
      const res = await activityLogApi.deleteByDate(cleanupMonth, cleanupYear);
      alert(`Successfully deleted ${res.deletedCount} logs.`);
      setShowCleanupModal(false);
      fetchLogs(1, true);
    } catch (error) {
      console.error("Cleanup failed", error);
      alert("Failed to cleanup logs.");
    } finally {
      setIsCleaning(false);
    }
  };

  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const response = await clientCompanyApi.getAll({ page: 1, limit: 1000 });
        setCompanies(response?.data || []);
      } catch (error) {
        console.error("Failed to fetch companies", error);
      }
    };
    if (isAdmin) {
      fetchCompanies();
    }
  }, [isAdmin]);

  const fetchLogs = useCallback(async (pageNum: number, isNewSearch = false) => {
    setLoading(true);
    try {
      const response = await activityLogApi.getAll({
        page: pageNum,
        limit,
        search,
        clientCompanyId: selectedCompanyId === "all" ? undefined : selectedCompanyId,
        sortBy: "createdAt",
        sortOrder: "desc",
      });

      if (isNewSearch) {
        setLogs(response.data);
      } else {
        setLogs((prev) => [...prev, ...response.data]);
      }
      setTotal(response.total);
    } catch (error) {
      console.error("Failed to fetch logs", error);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCompanyId, limit]);

  useEffect(() => {
    setPage(1);
    fetchLogs(1, true);
  }, [search, selectedCompanyId, fetchLogs]);

  const loadMore = () => {
    if (!loading && logs.length < total) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchLogs(nextPage);
    }
  };

  const getActionColor = (action: string) => {
    if (action.includes("Created")) return "bg-emerald-100 text-emerald-700 border-emerald-200";
    if (action.includes("Updated")) return "bg-blue-100 text-blue-700 border-blue-200";
    if (action.includes("Deleted")) return "bg-red-100 text-red-700 border-red-200";
    if (action.includes("Bulk")) return "bg-purple-100 text-purple-700 border-purple-200";
    return "bg-gray-100 text-gray-700 border-gray-200";
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <Header currentPage="admin-activity-log" />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-6 rounded-xl bg-white p-6 shadow-sm border border-gray-100">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <ListFilter className="h-6 w-6 text-blue-600" />
                  Admin Activity Log
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Monitor all actions performed across the system
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-row gap-3">
                <button
                  onClick={() => setShowCleanupModal(true)}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-red-600 border border-red-100 rounded-lg hover:bg-red-100 transition-all font-medium sm:col-span-2 lg:col-auto order-last lg:order-first"
                >
                  <Trash2 className="h-4 w-4" />
                  Cleanup Logs
                </button>

                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search logs..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full lg:w-64 pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <select
                    value={selectedCompanyId}
                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                    className="w-full lg:w-64 pl-10 pr-10 py-2 rounded-lg border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none appearance-none transition-all"
                  >
                    <option value="all">All Companies</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.clientCompanyName || c.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {/* Cleanup Modal */}
          {showCleanupModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">Cleanup Logs</h3>
                      <p className="text-xs text-red-500 font-semibold uppercase">Action cannot be undone</p>
                    </div>
                  </div>
                  
                  <p className="text-gray-500 mb-6 text-sm leading-relaxed">
                    Select a month and year to permanently remove all logs from that period. This helps keep your database size within limits.
                  </p>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Month</label>
                      <select 
                        value={cleanupMonth}
                        onChange={(e) => setCleanupMonth(Number(e.target.value))}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50/50"
                      >
                        {Array.from({ length: 12 }, (_, i) => (
                          <option key={i + 1} value={i + 1}>
                            {new Date(0, i).toLocaleString('default', { month: 'long' })}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Year</label>
                      <select 
                        value={cleanupYear}
                        onChange={(e) => setCleanupYear(Number(e.target.value))}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50/50"
                      >
                        {Array.from({ length: 5 }, (_, i) => (
                          <option key={i} value={new Date().getFullYear() - i}>
                            {new Date().getFullYear() - i}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={() => setShowCleanupModal(false)}
                      className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-gray-600 font-semibold hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCleanup}
                      disabled={isCleaning}
                      className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 disabled:opacity-50 shadow-lg shadow-red-200 transition-all active:scale-95"
                    >
                      {isCleaning ? "Cleaning..." : "Delete Permanently"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {logs.length === 0 && !loading ? (
              <div className="text-center py-20 bg-white rounded-xl border border-dashed border-gray-300">
                <Info className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900">No logs found</h3>
                <p className="text-gray-500">Try adjusting your filters or search term</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Desktop Table View */}
                <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-100">
                          <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">User</th>
                          <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Action</th>
                          <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Company</th>
                          <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Details</th>
                          <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {logs.map((log) => (
                          <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 align-top">
                              <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 shadow-sm border border-blue-200 shrink-0">
                                  <User className="h-4 w-4" />
                                </div>
                                <div className="flex flex-col">
                                  <span className="font-bold text-gray-900 leading-tight">
                                    {(!log.userName || log.userName.trim() === "" || log.userName.toLowerCase().includes("undefined")) ? "Admin" : log.userName}
                                  </span>
                                  {log.userEmail && (
                                    <span className="text-[10px] text-gray-500 font-medium">{log.userEmail}</span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 align-top">
                              <div className="flex flex-wrap gap-1">
                                <span className={`inline-block px-2.5 py-1 rounded-md text-[9px] font-bold border uppercase tracking-wider leading-tight shadow-sm max-w-[140px] text-center ${getActionColor(log.action)}`}>
                                  {log.action}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 align-top">
                              <span className="text-sm font-medium text-gray-600 flex items-center gap-2">
                                <Building2 className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                                <span className="truncate max-w-[150px]">
                                  {log.clientCompanyId ? (
                                    companies.find(c => c.id === log.clientCompanyId)?.clientCompanyName || "Selected Company"
                                  ) : (
                                    <span className="text-gray-400 italic">System</span>
                                  )}
                                </span>
                              </span>
                            </td>
                            <td className="px-6 py-4 align-top">
                              <button 
                                onClick={() => openDetails(log)}
                                className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg border border-blue-100 hover:bg-blue-600 hover:text-white transition-all shadow-sm active:scale-95 group"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span className="text-[10px] font-bold uppercase tracking-widest">View Details</span>
                              </button>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right align-top">
                              <div className="flex items-center justify-end gap-2 text-[11px] text-gray-500 font-medium">
                                <Clock className="h-3 w-3 text-gray-400" />
                                {new Date(log.createdAt).toLocaleString()}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden space-y-4">
                  {logs.map((log) => (
                    <div key={log.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4 active:scale-[0.98] transition-transform">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 shadow-inner border border-blue-200/50">
                            <User className="h-5 w-5" />
                          </div>
                          <div>
                            <span className="block font-bold text-gray-900 leading-tight">
                              {(!log.userName || log.userName.trim() === "" || log.userName.toLowerCase().includes("undefined")) ? "Admin" : log.userName}
                            </span>
                            {log.userEmail && (
                              <span className="block text-[10px] text-gray-400 font-medium mb-1">{log.userEmail}</span>
                            )}
                            <span className="text-[10px] text-gray-500 font-medium flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold border uppercase tracking-wider shadow-sm ${getActionColor(log.action)}`}>
                          {log.action}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 p-2.5 bg-gray-50 rounded-xl border border-gray-100">
                        <Building2 className="h-4 w-4 text-gray-400" />
                        <span className="text-xs font-semibold text-gray-600">
                          {log.clientCompanyId ? (
                            companies.find(c => c.id === log.clientCompanyId)?.clientCompanyName || "Selected Company"
                          ) : (
                            <span className="italic opacity-60">System Log</span>
                          )}
                        </span>
                      </div>

                      <div className="pt-2">
                        <button 
                          onClick={() => openDetails(log)}
                          className="w-full flex items-center justify-center gap-2 py-3 bg-blue-50 text-blue-600 rounded-xl border border-blue-100 font-bold text-xs active:scale-[0.98] transition-all"
                        >
                          <Eye className="h-4 w-4" />
                          View Detailed Activity
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {logs.length < total && (
                  <div className="p-6 md:p-4 bg-white/50 md:bg-transparent rounded-2xl md:rounded-none md:border-t border-gray-100 text-center">
                    <button
                      onClick={loadMore}
                      disabled={loading}
                      className="w-full md:w-auto px-8 py-3.5 md:py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-300 hover:shadow-md transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 mx-auto"
                    >
                      {loading ? (
                        <>
                          <div className="h-4 w-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
                          Loading...
                        </>
                      ) : (
                        "Load More Activity"
                      )}
                    </button>
                  </div>
                )}
              </div>
            )
            }

            {loading && logs.length === 0 && (
              <div className="flex justify-center py-24">
                <div className="h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin shadow-lg"></div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Details Modal */}
      {showDetailsModal && selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-4 py-6 sm:px-0">
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowDetailsModal(false)}></div>
          <div className="relative z-50 w-full max-w-4xl transform overflow-hidden rounded-lg bg-white shadow-xl transition-all">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                  <Info className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{selectedLog.action}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(selectedLog.createdAt).toLocaleString()}
                    </span>
                    <span className="text-gray-300">|</span>
                    <span className="text-xs font-medium text-blue-600">{selectedLog.userName}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setShowDetailsModal(false)}
                className="rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="max-h-[70vh] overflow-y-auto bg-white p-6">
              {(() => {
                let parsedDetails: any = null;
                try {
                  parsedDetails = typeof selectedLog.details === 'string' ? JSON.parse(selectedLog.details) : selectedLog.details;
                } catch (e) {
                  return (
                    <div className="py-12 text-center">
                      <p className="text-sm text-gray-500 italic">No detailed information available.</p>
                    </div>
                  );
                }

                if (!parsedDetails) return null;

                // New Bulk Attendance Format
                if (parsedDetails.logs && (parsedDetails.logs.added || parsedDetails.logs.updated || parsedDetails.logs.removed)) {
                  const { added, updated, removed } = parsedDetails.logs;
                  const isMonthly = selectedLog.action.includes('Monthly');

                  const renderEmployeeSection = (emp: any, type: 'added' | 'updated' | 'removed') => {
                    const getVal = (obj: any, key: string) => {
                      if (!obj) return '-';
                      if (isMonthly) return obj[key] ?? '0';
                      const day = new Date(parsedDetails.date).getDate();
                      const list = obj[key] || [];
                      return list.includes(day) ? 'Present' : 'Absent';
                    };

                    const keys = isMonthly 
                      ? ['days', 'nightDays', 'extraDuties', 'nightExtraDuties']
                      : ['daysPresent', 'nightDaysPresent', 'extraDutiesDays', 'nightExtraDutiesDays'];
                    const labels = ['Day', 'Night', 'Extra', 'N-Extra'];

                    return (
                      <div key={emp.biodataId} className="mb-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                        <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                          <div className="flex items-center space-x-3">
                            {emp.photo ? (
                              <img src={emp.photo} className="h-10 w-10 rounded-full object-cover border border-gray-200" />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
                                <User className="h-5 w-5 text-gray-400" />
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-bold text-gray-900">{emp.name}</p>
                              <p className="text-[10px] text-gray-500 uppercase tracking-wider">{emp.biodataId}</p>
                            </div>
                          </div>
                          <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${
                            type === 'added' ? 'bg-green-100 text-green-700' :
                            type === 'removed' ? 'bg-red-100 text-red-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {type}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                          {keys.map((key, i) => (
                            <div key={key} className="rounded-md bg-gray-50 p-2">
                              <p className="text-[10px] font-medium text-gray-500 uppercase">{labels[i]}</p>
                              <div className="mt-1 text-xs font-semibold text-gray-900">
                                {type === 'updated' ? (
                                  <div className="flex items-center space-x-1">
                                    <span className="text-gray-400 line-through">{getVal(emp.before, key)}</span>
                                    <span className="text-blue-500">→</span>
                                    <span>{getVal(emp.after, key)}</span>
                                  </div>
                                ) : (
                                  <span>{getVal(type === 'added' ? emp.after : emp.before, key)}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  };

                  return (
                    <div className="space-y-6">
                      <div className="rounded-lg bg-blue-50 p-4 border border-blue-100">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wider mb-1">Period / Date</p>
                            <p className="text-sm font-bold text-blue-900">
                              {isMonthly 
                                ? `${new Date(0, parsedDetails.month - 1).toLocaleString('default', { month: 'long' })} ${parsedDetails.year}` 
                                : new Date(parsedDetails.date).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex gap-4">
                            <div>
                              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Total Changes</p>
                              <p className="text-sm font-bold text-gray-900">{added.length + updated.length + removed.length} Records</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {added.length > 0 && (
                        <div>
                          <h4 className="mb-3 text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-green-500" />
                            Added Records ({added.length})
                          </h4>
                          {added.map((emp: any) => renderEmployeeSection(emp, 'added'))}
                        </div>
                      )}

                      {updated.length > 0 && (
                        <div>
                          <h4 className="mb-3 text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-blue-500" />
                            Updated Records ({updated.length})
                          </h4>
                          {updated.map((emp: any) => renderEmployeeSection(emp, 'updated'))}
                        </div>
                      )}

                      {removed.length > 0 && (
                        <div>
                          <h4 className="mb-3 text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-red-500" />
                            Removed Records ({removed.length})
                          </h4>
                          {removed.map((emp: any) => renderEmployeeSection(emp, 'removed'))}
                        </div>
                      )}
                    </div>
                  );
                }

                // Traditional Single-Employee Format
                return (
                  <div className="space-y-6">
                    {parsedDetails.employee && (
                      <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg border border-gray-100">
                        {parsedDetails.employee.photo ? (
                          <img src={parsedDetails.employee.photo} alt="" className="h-16 w-16 rounded-full object-cover border-2 border-white shadow-sm" />
                        ) : (
                          <div className="h-16 w-16 rounded-full bg-white flex items-center justify-center border border-gray-200">
                            <User className="h-8 w-8 text-gray-300" />
                          </div>
                        )}
                        <div>
                          <h4 className="text-lg font-bold text-gray-900">{parsedDetails.employee.name || `${parsedDetails.employee.firstName} ${parsedDetails.employee.lastName}`}</h4>
                          <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 uppercase tracking-wider">
                            {parsedDetails.employeeType || 'Employee'}
                          </span>
                        </div>
                      </div>
                    )}

                    {parsedDetails.changes && (
                      <div>
                        <h5 className="mb-3 text-xs font-bold text-gray-500 uppercase tracking-widest">Modification Details</h5>
                        <div className="grid grid-cols-1 gap-2">
                          {Object.entries(parsedDetails.changes).map(([key, value]) => (
                            <div key={key} className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200 hover:border-blue-100 transition-colors">
                              <span className="text-xs font-medium text-gray-500 uppercase">{key.replace(/([A-Z])/g, ' $1')}</span>
                              <span className="text-sm font-bold text-gray-900">{String(value)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {Object.entries(parsedDetails)
                        .filter(([key]) => !['employee', 'biodataId', 'attendanceId', 'changes', 'logs', 'summary'].includes(key))
                        .map(([key, value]) => (
                          <div key={key} className="p-3 bg-gray-50/50 rounded-lg border border-gray-100">
                            <span className="text-[10px] font-bold text-gray-400 uppercase">{key}</span>
                            <p className="text-sm font-medium text-gray-700">{String(value)}</p>
                          </div>
                        ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-6 py-4">
               <div className="flex items-center gap-2 text-gray-500">
                  <Building2 className="h-4 w-4" />
                  <span className="text-xs font-medium">
                    {selectedLog.clientCompanyId ? companies.find(c => c.id === selectedLog.clientCompanyId)?.clientCompanyName || "Company View" : "System Administration"}
                  </span>
               </div>
               <button 
                 onClick={() => setShowDetailsModal(false)}
                 className="rounded-md bg-white border border-gray-300 px-6 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
               >
                 Close
               </button>
            </div>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
};

export default AdminActivityLogPage;

