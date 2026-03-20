"use client";

import { useEffect, useState } from "react";
import { getCurrentMonth, getCurrentYear } from "@/lib/utils";

interface Staff {
  id: number;
  name: string;
  email: string;
  role: string;
  unitId: number;
  unitName: string;
  departmentId?: number;
  departmentName?: string;
  validationStatus?: 'At Post' | 'Not At Post';
  comments?: string;
}

interface Department {
  id: number;
  name: string;
  description?: string;
}

export default function InchargeDashboard({ user }: { user: any }) {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [validations, setValidations] = useState<any[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<Set<number>>(new Set());
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [selectedYear, setSelectedYear] = useState(getCurrentYear());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [validationData, setValidationData] = useState({
    staffIds: [] as number[],
    validationStatus: '' as 'At Post' | 'Not At Post' | '',
    comments: '',
  });
  const [filters, setFilters] = useState({
    department: '',
    status: '',
  });
  const [showUnitStats, setShowUnitStats] = useState(false);
  const [unitStatistics, setUnitStatistics] = useState<any[]>([]);
  const [showValidationSettings, setShowValidationSettings] = useState(false);
  const [validationPeriod, setValidationPeriod] = useState({
    startDate: '',
    endDate: '',
    startTime: '08:00',
    endTime: '17:00',
  });
  const [isValidationAllowed, setIsValidationAllowed] = useState(true);
  const [validationMessage, setValidationMessage] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    perPage: 20,
    totalItems: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const isHRIncharge = user?.unitName === 'Human Resources';

  useEffect(() => {
    fetchData();
    checkValidationPeriod();
  }, [selectedMonth, selectedYear, filters, currentPage, perPage]);

  const fetchData = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setError("");
      const { apiClient } = await import("@/lib/api");
      
      const filterParams = {
        department: filters.department ? parseInt(filters.department) : undefined,
        status: filters.status || undefined,
        month: selectedMonth,
        year: selectedYear,
        page: currentPage,
        perPage: perPage,
      };
      
      // Fetch units data if HR incharge
      const promises = [
        apiClient.getStaff(token, filterParams),
        apiClient.getDepartments(token),
        apiClient.getValidations(token, selectedMonth, selectedYear),
      ];
      
      if (isHRIncharge) {
        promises.push(apiClient.getUnits(token));
      }
      
      const results = await Promise.all(promises);
      const [staffData, departmentsData, validationsData, unitsData] = results;

      setStaff(staffData.staff || []);
      setDepartments(departmentsData.departments || []);
      setValidations(validationsData.validations || []);
      
      if (isHRIncharge && unitsData) {
        setUnits(unitsData.units || []);
      }
      
      if (staffData.pagination) {
        setPagination(staffData.pagination);
      }
      
      setLoading(false);
    } catch (error: any) {
      console.error("Error fetching data:", error);
      setError(error.message || "Failed to fetch data");
      setLoading(false);
    }
  };

  const handleValidateClick = (staffIds: number[], status: 'At Post' | 'Not At Post') => {
    setValidationData({
      staffIds,
      validationStatus: status,
      comments: '',
    });
    setShowValidationModal(true);
  };

  const handleValidateSubmit = async () => {
    if (!validationData.validationStatus) {
      setError("Please select a validation status");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setError("");
      const { apiClient } = await import("@/lib/api");
      await apiClient.validateStaff(token, {
        staffIds: validationData.staffIds,
        month: selectedMonth,
        year: selectedYear,
        validationStatus: validationData.validationStatus,
        comments: validationData.comments || undefined,
      });
      
      setShowValidationModal(false);
      setValidationData({ staffIds: [], validationStatus: '', comments: '' });
      setSelectedStaff(new Set());
      fetchData();
    } catch (error: any) {
      console.error("Error validating staff:", error);
      setError(error.message || "Failed to validate staff");
    }
  };

  const handleValidate = async (staffIds: number[]) => {
    // Open modal for validation
    handleValidateClick(staffIds, '' as any);
  };

  const handleCancelValidation = async (staffIds: number[]) => {
    if (!confirm('Are you sure you want to cancel this validation? This will allow re-validation.')) {
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setError("");
      const { apiClient } = await import("@/lib/api");
      await apiClient.cancelValidation(token, {
        staffIds,
        month: selectedMonth,
        year: selectedYear,
      });
      
      fetchData();
    } catch (error: any) {
      console.error("Error cancelling validation:", error);
      setError(error.message || "Failed to cancel validation");
    }
  };

  const handleViewUnitStats = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setError("");
      const { apiClient } = await import("@/lib/api");
      const statsData = await apiClient.getUnitStatistics(token, selectedMonth, selectedYear);
      setUnitStatistics(statsData.statistics || []);
      setShowUnitStats(true);
    } catch (error: any) {
      console.error("Error fetching unit statistics:", error);
      setError(error.message || "Failed to fetch unit statistics");
    }
  };

  const handleExport = async (format: 'csv' | 'excel' = 'csv') => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setError("");
      const { apiClient } = await import("@/lib/api");
      const blob = await apiClient.exportValidations(token, selectedMonth, selectedYear, format);
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `validations_${selectedMonth}_${selectedYear}.${format === 'excel' ? 'xlsx' : 'csv'}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      console.error("Error exporting validations:", error);
      setError(error.message || "Failed to export validations");
    }
  };

  const checkValidationPeriod = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const { apiClient } = await import("@/lib/api");
      const result = await apiClient.checkValidationAllowed(token, selectedMonth, selectedYear);
      setIsValidationAllowed(result.isAllowed || false);
      setValidationMessage(result.reason || '');
      
      // Load existing period if available
      const periodResult = await apiClient.getValidationPeriod(token, selectedMonth, selectedYear);
      if (periodResult.settings) {
        // Parse datetime to separate date and time
        const startDateTime = new Date(periodResult.settings.startDate);
        const endDateTime = new Date(periodResult.settings.endDate);
        
        const startDate = startDateTime.toISOString().split('T')[0];
        const endDate = endDateTime.toISOString().split('T')[0];
        const startTime = startDateTime.toTimeString().slice(0, 5);
        const endTime = endDateTime.toTimeString().slice(0, 5);
        
        setValidationPeriod({
          startDate,
          endDate,
          startTime,
          endTime,
        });
      } else {
        // Reset if no period found
        setValidationPeriod({
          startDate: '',
          endDate: '',
          startTime: '08:00',
          endTime: '17:00',
        });
      }
    } catch (error: any) {
      console.error("Error checking validation period:", error);
    }
  };

  const getValidationPeriodStatus = () => {
    if (!validationPeriod.startDate || !validationPeriod.endDate) {
      return { status: 'none', color: 'gray' };
    }

    const now = new Date();
    const start = new Date(`${validationPeriod.startDate}T${validationPeriod.startTime}:00`);
    const end = new Date(`${validationPeriod.endDate}T${validationPeriod.endTime}:00`);
    
    // Calculate time difference in hours
    const hoursUntilEnd = (end.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    if (now < start) {
      // Not started yet
      return { status: 'pending', color: 'orange', message: 'Not Started' };
    } else if (now > end) {
      // Ended
      return { status: 'ended', color: 'gray', message: 'Ended' };
    } else if (hoursUntilEnd <= 8) {
      // Less than 8 hours remaining - urgent
      return { status: 'urgent', color: 'red', message: 'Ending Soon', blink: true };
    } else {
      // Active
      return { status: 'active', color: 'green', message: 'Active' };
    }
  };

  const formatDateTime = (date: string, time: string) => {
    if (!date || !time) return '';
    const dateObj = new Date(`${date}T${time}:00`);
    return dateObj.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const handleSetValidationPeriod = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    if (!validationPeriod.startDate || !validationPeriod.endDate) {
      setError("Please select both start and end dates");
      return;
    }

    if (!validationPeriod.startTime || !validationPeriod.endTime) {
      setError("Please select both start and end times");
      return;
    }

    try {
      setError("");
      const { apiClient } = await import("@/lib/api");
      await apiClient.setValidationPeriod(token, {
        month: selectedMonth,
        year: selectedYear,
        startDate: validationPeriod.startDate,
        endDate: validationPeriod.endDate,
        startTime: validationPeriod.startTime,
        endTime: validationPeriod.endTime,
      });
      
      setShowValidationSettings(false);
      checkValidationPeriod();
      alert("Validation period set successfully!");
    } catch (error: any) {
      console.error("Error setting validation period:", error);
      setError(error.message || "Failed to set validation period");
    }
  };

  const isMonthInFuture = () => {
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    const selectedMonthIndex = months.indexOf(selectedMonth) + 1;

    if (selectedYear > currentYear) return true;
    if (selectedYear === currentYear && selectedMonthIndex > currentMonth) return true;
    return false;
  };

  const toggleStaff = (staffId: number) => {
    const newSelected = new Set(selectedStaff);
    if (newSelected.has(staffId)) {
      newSelected.delete(staffId);
    } else {
      newSelected.add(staffId);
    }
    setSelectedStaff(newSelected);
  };

  const toggleAll = () => {
    if (selectedStaff.size === staff.length) {
      setSelectedStaff(new Set());
    } else {
      setSelectedStaff(new Set(staff.map((s) => s.id)));
    }
  };

  const validatedStaff = staff.filter((s) =>
    validations.some((v) => v.staffId === s.id && v.validated)
  );

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Total Staff in Unit</p>
              <p className="text-3xl font-bold text-gray-800">{staff.length}</p>
            </div>
            <svg className="w-12 h-12 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Validated This Month</p>
              <p className="text-3xl font-bold text-gray-800">{validatedStaff.length}</p>
            </div>
            <svg className="w-12 h-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>

        {isHRIncharge && (
          <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Total Units</p>
                <p className="text-3xl font-bold text-gray-800">{units.length}</p>
              </div>
              <svg className="w-12 h-12 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Validation Period Display */}
      {validationPeriod.startDate && validationPeriod.endDate && (() => {
        const periodStatus = getValidationPeriodStatus();
        return (
          <div className={`bg-white rounded-xl shadow-md p-6 border-l-4 ${
            periodStatus.color === 'orange' ? 'border-orange-500' :
            periodStatus.color === 'green' ? 'border-green-500' :
            periodStatus.color === 'red' ? 'border-red-500' :
            'border-gray-500'
          }`}>
            <style jsx>{`
              @keyframes blink {
                0%, 50%, 100% { opacity: 1; }
                25%, 75% { opacity: 0.3; }
              }
              .blink-animation {
                animation: blink 1.5s ease-in-out infinite;
              }
            `}</style>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h3 className="text-lg font-bold text-gray-800">Validation Period - {selectedMonth} {selectedYear}</h3>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-600">Start:</span>
                    <span className={`text-sm font-semibold ${
                      periodStatus.color === 'orange' ? 'text-orange-600' :
                      periodStatus.color === 'green' ? 'text-green-600' :
                      'text-gray-600'
                    }`}>
                      {formatDateTime(validationPeriod.startDate, validationPeriod.startTime)}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-600">End:</span>
                    <span className={`text-sm font-semibold ${
                      periodStatus.color === 'red' ? 'text-red-600' :
                      periodStatus.color === 'green' ? 'text-green-600' :
                      periodStatus.color === 'orange' ? 'text-orange-600' :
                      'text-gray-600'
                    } ${periodStatus.blink ? 'blink-animation' : ''}`}>
                      {formatDateTime(validationPeriod.endDate, validationPeriod.endTime)}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className={`px-4 py-2 rounded-full text-sm font-bold ${
                periodStatus.color === 'orange' ? 'bg-orange-100 text-orange-800' :
                periodStatus.color === 'green' ? 'bg-green-100 text-green-800' :
                periodStatus.color === 'red' ? 'bg-red-100 text-red-800' :
                'bg-gray-100 text-gray-800'
              } ${periodStatus.blink ? 'blink-animation' : ''}`}>
                {periodStatus.message}
              </div>
            </div>
          </div>
        );
      })()}

      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Staff Validation</h2>
          <div className="flex gap-3">
            {user?.unitName === 'Human Resources' && (
              <>
                <button
                  onClick={handleViewUnitStats}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  Unit Statistics
                </button>
                <button
                  onClick={() => handleExport('csv')}
                  className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg transition"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Export CSV
                </button>
              </>
            )}
            {selectedStaff.size > 0 && (
              <button
                onClick={() => handleValidate(Array.from(selectedStaff))}
                className="flex items-center gap-2 px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Validate Selected ({selectedStaff.size})
              </button>
            )}
          </div>
        </div>

        <div className="mb-4 flex gap-4 items-center">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          >
            {months.map((month) => (
              <option key={month} value={month}>
                {month}
              </option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          >
            {[2024, 2025, 2026].map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
          {isHRIncharge && (
            <button
              onClick={() => setShowValidationSettings(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Set Period
            </button>
          )}
          {!isValidationAllowed && (
            <div className="px-4 py-2 bg-yellow-100 text-yellow-800 rounded-lg text-sm">
              {validationMessage}
            </div>
          )}
          <select
            value={filters.department}
            onChange={(e) => setFilters({ ...filters, department: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="">All Status</option>
            <option value="At Post">At Post</option>
            <option value="Not At Post">Not At Post</option>
            <option value="Not Validated">Not Validated</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedStaff.size === staff.length && staff.length > 0}
                    onChange={toggleAll}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Comments</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {staff.map((s) => {
                const isValidated = s.validationStatus !== null && s.validationStatus !== undefined;
                return (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedStaff.has(s.id)}
                        onChange={() => toggleStaff(s.id)}
                        disabled={isValidated}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                      />
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-800">{s.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{s.email}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{s.departmentName || 'N/A'}</td>
                    <td className="px-6 py-4">
                      {isValidated ? (
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          s.validationStatus === 'At Post' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {s.validationStatus}
                        </span>
                      ) : (
                        <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-semibold">
                          Not Validated
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                      {s.comments || '-'}
                    </td>
                    <td className="px-6 py-4">
                      {!isValidated ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleValidateClick([s.id], 'At Post')}
                            disabled={!isValidationAllowed || isMonthInFuture()}
                            className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                            title={!isValidationAllowed ? validationMessage : isMonthInFuture() ? 'Cannot validate future months' : ''}
                          >
                            At Post
                          </button>
                          <button
                            onClick={() => handleValidateClick([s.id], 'Not At Post')}
                            disabled={!isValidationAllowed || isMonthInFuture()}
                            className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                            title={!isValidationAllowed ? validationMessage : isMonthInFuture() ? 'Cannot validate future months' : ''}
                          >
                            Not At Post
                          </button>
                        </div>
                      ) : (
                        isValidationAllowed && !isMonthInFuture() && (
                          <button
                            onClick={() => handleCancelValidation([s.id])}
                            className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white text-sm rounded-lg transition"
                            title="Cancel validation to make corrections"
                          >
                            Cancel Validation
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Controls */}
        <div className="mt-4 flex items-center justify-between border-t pt-4">
          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-700">
              Showing {staff.length > 0 ? ((currentPage - 1) * perPage) + 1 : 0} to {Math.min(currentPage * perPage, pagination.totalItems)} of {pagination.totalItems} staff
            </div>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(parseInt(e.target.value));
                setCurrentPage(1);
              }}
              className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="10">10 per page</option>
              <option value="20">20 per page</option>
              <option value="50">50 per page</option>
              <option value="100">100 per page</option>
            </select>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={!pagination.hasPrevPage}
              className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              First
            </button>
            <button
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={!pagination.hasPrevPage}
              className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              Previous
            </button>
            <span className="px-4 py-1 text-sm text-gray-700">
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={!pagination.hasNextPage}
              className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              Next
            </button>
            <button
              onClick={() => setCurrentPage(pagination.totalPages)}
              disabled={!pagination.hasNextPage}
              className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              Last
            </button>
          </div>
        </div>
      </div>

      {showValidationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-bold mb-4">Validate Staff</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Status</label>
                <select
                  value={validationData.validationStatus}
                  onChange={(e) => setValidationData({
                    ...validationData,
                    validationStatus: e.target.value as 'At Post' | 'Not At Post'
                  })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                >
                  <option value="">Select Status</option>
                  <option value="At Post">At Post</option>
                  <option value="Not At Post">Not At Post</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Comments (Optional)</label>
                <textarea
                  value={validationData.comments}
                  onChange={(e) => setValidationData({
                    ...validationData,
                    comments: e.target.value
                  })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  rows={3}
                  placeholder="Add any comments..."
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setShowValidationModal(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleValidateSubmit}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
                >
                  Validate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showUnitStats && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Unit Validation Statistics - {selectedMonth} {selectedYear}</h3>
              <button
                onClick={() => setShowUnitStats(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Unit Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Staff</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Validated</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">At Post</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Not At Post</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {unitStatistics.map((unit) => {
                    const pending = parseInt(unit.totalStaff) - parseInt(unit.totalValidated);
                    return (
                      <tr key={unit.unitId} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm font-medium text-gray-800">{unit.unitName}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{unit.totalStaff}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{unit.totalValidated}</td>
                        <td className="px-6 py-4">
                          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                            {unit.totalAtPost || 0}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold">
                            {unit.totalNotAtPost || 0}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-semibold">
                            {pending}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setShowUnitStats(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showValidationSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-bold mb-4">Set Validation Period</h3>
            <p className="text-sm text-gray-600 mb-4">
              Set the start and end dates/times for validation period: {selectedMonth} {selectedYear}
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Start Date</label>
                <input
                  type="date"
                  value={validationPeriod.startDate}
                  onChange={(e) => setValidationPeriod({
                    ...validationPeriod,
                    startDate: e.target.value
                  })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Start Time</label>
                <input
                  type="time"
                  value={validationPeriod.startTime}
                  onChange={(e) => setValidationPeriod({
                    ...validationPeriod,
                    startTime: e.target.value
                  })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">End Date</label>
                <input
                  type="date"
                  value={validationPeriod.endDate}
                  onChange={(e) => setValidationPeriod({
                    ...validationPeriod,
                    endDate: e.target.value
                  })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">End Time</label>
                <input
                  type="time"
                  value={validationPeriod.endTime}
                  onChange={(e) => setValidationPeriod({
                    ...validationPeriod,
                    endTime: e.target.value
                  })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setShowValidationSettings(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSetValidationPeriod}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition"
                >
                  Save Period
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
