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

export default function AdminDashboard({ user }: { user: any }) {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [validations, setValidations] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [showAddStaff, setShowAddStaff] = useState(false);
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
    unit: '',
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

  const [newStaff, setNewStaff] = useState({
    name: "",
    email: "",
    password: "",
    unitId: 0,
  });

  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [unitStatsSearch, setUnitStatsSearch] = useState("");
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const [passwordError, setPasswordError] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    fetchData();
    checkValidationPeriod();
  }, [selectedMonth, selectedYear, filters, currentPage, perPage]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
      fetchData();
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchData = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    
    try {
      setError("");
      const { apiClient } = await import("@/lib/api");
      
      const filterParams = {
        unit: filters.unit ? parseInt(filters.unit) : undefined,
        department: filters.department ? parseInt(filters.department) : undefined,
        status: filters.status ? (filters.status as 'At Post' | 'Not At Post' | 'Not Validated' | 'Validated') : undefined,
        month: selectedMonth,
        year: selectedYear,
        page: currentPage,
        perPage: perPage,
        search: searchQuery || undefined,
      };
      
      const [staffData, unitsData, departmentsData, validationsData] = await Promise.all([
        apiClient.getStaff(token, filterParams),
        apiClient.getUnits(token),
        apiClient.getDepartments(token),
        apiClient.getValidations(token, selectedMonth, selectedYear),
      ]);

      setStaff(staffData.staff || []);
      setUnits(unitsData.units || []);
      setDepartments(departmentsData.departments || []);
      setValidations(validationsData.validations || []);
      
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

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setError("");
      const { apiClient } = await import("@/lib/api");
      await apiClient.createStaff(token, newStaff);
      
      setShowAddStaff(false);
      setNewStaff({ name: "", email: "", password: "", unitId: 0 });
      fetchData();
    } catch (error: any) {
      console.error("Error adding staff:", error);
      setError(error.message || "Failed to add staff");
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

  const handleExport = async (format: 'csv' | 'excel' | 'pdf') => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setError("");
      const { apiClient } = await import("@/lib/api");
      const blob = await apiClient.exportValidations(token, selectedMonth, selectedYear, format);

      const ext = format === 'excel' ? 'xlsx' : format;
      const filename = `validations_${selectedMonth}_${selectedYear}.${ext}`;

      // Use FileReader to convert to data URL — avoids IDM interception of blob: URLs
      const reader = new FileReader();
      reader.onload = () => {
        const a = document.createElement('a');
        a.href = reader.result as string;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      };
      reader.readAsDataURL(blob);
    } catch (error: any) {
      console.error("Error exporting validations:", error);
      setError(error.message || "Failed to export validations");
    }
  };

  const handleDownloadTemplate = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setError("");
      const { apiClient } = await import("@/lib/api");
      const blob = await apiClient.downloadImportTemplate(token);
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'staff_import_template.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      console.error("Error downloading template:", error);
      setError(error.message || "Failed to download template");
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImportFile(e.target.files[0]);
      setImportResult(null);
    }
  };

  const handleImportStaff = async () => {
    if (!importFile) {
      setError("Please select a CSV file");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setImporting(true);
      setError("");
      const { apiClient } = await import("@/lib/api");
      const result = await apiClient.importStaff(token, importFile);
      
      setImportResult(result.summary);
      setImportFile(null);
      
      // Refresh staff list
      fetchData();
      
      // Show success message
      if (result.summary.imported > 0) {
        alert(`Successfully imported ${result.summary.imported} staff members!`);
      }
    } catch (error: any) {
      console.error("Error importing staff:", error);
      setError(error.message || "Failed to import staff");
    } finally {
      setImporting(false);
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

  const getCurrentMonthIndex = () => {
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    const currentDate = new Date();
    return months.indexOf(selectedMonth) + 1;
  };

  const getCurrentYearValue = () => {
    return selectedYear;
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

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError("New passwords do not match");
      return;
    }
    if (passwordForm.new_password.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      return;
    }
    setPasswordLoading(true);
    try {
      const token = localStorage.getItem("token")!;
      const { apiClient } = await import("@/lib/api");
      await apiClient.changePassword(token, passwordForm);
      setShowChangePassword(false);
      setPasswordForm({ current_password: "", new_password: "", confirm_password: "" });
      alert("Password changed successfully!");
    } catch (err: any) {
      setPasswordError(err.message || "Failed to change password");
    } finally {
      setPasswordLoading(false);
    }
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
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Total Staff</p>
              <p className="text-3xl font-bold text-gray-800">{pagination.totalItems || staff.length}</p>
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
          <h2 className="text-2xl font-bold text-gray-800">Staff Management</h2>
          <div className="flex items-center gap-3">
            {selectedStaff.size > 0 && (
              <button
                onClick={() => handleValidate(Array.from(selectedStaff))}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Validate Selected ({selectedStaff.size})
              </button>
            )}
            {/* Actions dropdown menu */}
            <div className="relative">
              <button
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 hover:bg-gray-900 text-white text-sm rounded-lg transition"
                title="Actions"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                <span className="font-medium">Menu</span>
              </button>
              {showActionsMenu && (
                <>
                  {/* Backdrop to close menu */}
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowActionsMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-lg border border-gray-100 z-20 py-1">
                    <button
                      onClick={() => { handleViewUnitStats(); setShowActionsMenu(false); }}
                      className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-purple-50 hover:text-purple-700 transition"
                    >
                      <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      Unit Statistics
                    </button>
                    <button
                      onClick={() => { handleExport('csv'); setShowActionsMenu(false); }}
                      className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-teal-50 hover:text-teal-700 transition"
                    >
                      <svg className="w-4 h-4 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Export CSV
                    </button>
                    <button
                      onClick={() => { handleExport('excel'); setShowActionsMenu(false); }}
                      className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-green-50 hover:text-green-700 transition"
                    >
                      <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Export Excel
                    </button>
                    <button
                      onClick={() => { handleExport('pdf'); setShowActionsMenu(false); }}
                      className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-red-700 transition"
                    >
                      <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                      Export PDF
                    </button>
                    <div className="border-t border-gray-100" />
                    <button
                      onClick={() => { setShowAddStaff(!showAddStaff); setShowActionsMenu(false); }}
                      className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition"
                    >
                      <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                      </svg>
                      Add New Staff
                    </button>
                    <button
                      onClick={() => { setShowImportModal(true); setShowActionsMenu(false); }}
                      className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 transition"
                    >
                      <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      Import Staff
                    </button>
                    <div className="border-t border-gray-100" />
                    <button
                      onClick={() => { setShowValidationSettings(true); setShowActionsMenu(false); }}
                      className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-700 transition"
                    >
                      <svg className="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Set Validation Period
                    </button>
                    <div className="border-t border-gray-100" />
                    <button
                      onClick={() => { setShowChangePassword(true); setShowActionsMenu(false); }}
                      className="flex items-center gap-3 w-full px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition"
                    >
                      <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                      </svg>
                      Change Password
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {showAddStaff && (
          <form onSubmit={handleAddStaff} className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Full Name"
                value={newStaff.name}
                onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
              <input
                type="email"
                placeholder="Email"
                value={newStaff.email}
                onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
              <input
                type="password"
                placeholder="Password"
                value={newStaff.password}
                onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
              <input
                type="number"
                placeholder="Unit ID"
                value={newStaff.unitId || ""}
                onChange={(e) => setNewStaff({ ...newStaff, unitId: parseInt(e.target.value) || 0 })}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
                min="1"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition"
            >
              Add Staff
            </button>
          </form>
        )}

        <div className="mb-4 flex flex-wrap gap-2 items-center">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          >
            {months.map((month) => {
              const monthIndex = months.indexOf(month) + 1;
              const currentDate = new Date();
              const currentMonth = currentDate.getMonth() + 1;
              const currentYear = currentDate.getFullYear();
              const isFuture = (selectedYear > currentYear) || (selectedYear === currentYear && monthIndex > currentMonth);
              
              return (
                <option key={month} value={month} disabled={isFuture}>
                  {month} {isFuture ? '(Future)' : ''}
                </option>
              );
            })}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          >
            {[2024, 2025, 2026].map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
          {!isValidationAllowed && (
            <div className="px-4 py-2 bg-yellow-100 text-yellow-800 rounded-lg text-sm">
              {validationMessage}
            </div>
          )}
          <select
            value={filters.unit}
            onChange={(e) => setFilters({ ...filters, unit: e.target.value })}
            className="px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="">All Units</option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>{unit.name}</option>
            ))}
          </select>
          <select
            value={filters.department}
            onChange={(e) => setFilters({ ...filters, department: e.target.value })}
            className="px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-w-0 max-w-[220px]"
          >
            <option value="">All Status</option>
            <option value="At Post">At Post</option>
            <option value="Not At Post">Not At Post</option>
            <option value="Validated">Validated (At Post + Not At Post)</option>
            <option value="Not Validated">Not Validated</option>
          </select>
          <input
            type="text"
            placeholder="Search by name, ID or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none flex-1 min-w-[180px]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2.5 text-left">
                  <input
                    type="checkbox"
                    checked={selectedStaff.size === staff.length && staff.length > 0}
                    onChange={toggleAll}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Unit</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Comments</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {staff.map((s) => {
                const isValidated = s.validationStatus !== null && s.validationStatus !== undefined;
                return (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedStaff.has(s.id)}
                        onChange={() => toggleStaff(s.id)}
                        disabled={isValidated}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-sm text-gray-800">{s.name}</td>
                    <td className="px-4 py-2.5 text-sm text-gray-600">{s.email}</td>
                    <td className="px-4 py-2.5 text-sm text-gray-600">{s.unitName}</td>
                    <td className="px-4 py-2.5 text-sm text-gray-600">{s.departmentName || 'N/A'}</td>
                    <td className="px-4 py-2.5">
                      {isValidated ? (
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          s.validationStatus === 'At Post' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {s.validationStatus}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded-full text-xs font-semibold">
                          Not Validated
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-sm text-gray-600 max-w-xs truncate">
                      {s.comments || '-'}
                    </td>
                    <td className="px-4 py-2.5">
                      {!isValidated ? (
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => handleValidateClick([s.id], 'At Post')}
                            disabled={!isValidationAllowed || isMonthInFuture()}
                            className="px-2 py-1 bg-green-600 hover:bg-green-700 text-white text-xs rounded transition disabled:opacity-50 disabled:cursor-not-allowed"
                            title={!isValidationAllowed ? validationMessage : isMonthInFuture() ? 'Cannot validate future months' : ''}
                          >
                            At Post
                          </button>
                          <button
                            onClick={() => handleValidateClick([s.id], 'Not At Post')}
                            disabled={!isValidationAllowed || isMonthInFuture()}
                            className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded transition disabled:opacity-50 disabled:cursor-not-allowed"
                            title={!isValidationAllowed ? validationMessage : isMonthInFuture() ? 'Cannot validate future months' : ''}
                          >
                            Not At Post
                          </button>
                        </div>
                      ) : (
                        isValidationAllowed && !isMonthInFuture() && (
                          <button
                            onClick={() => handleCancelValidation([s.id])}
                            className="px-2 py-1 bg-orange-600 hover:bg-orange-700 text-white text-xs rounded transition"
                            title="Cancel validation to make corrections"
                          >
                            Cancel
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
            <div className="mb-4 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Total Units:</strong> {unitStatistics.length}
              </p>
            </div>
            <div className="mb-3">
              <input
                type="text"
                placeholder="Search units..."
                value={unitStatsSearch}
                onChange={(e) => setUnitStatsSearch(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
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
                  {unitStatistics
                    .filter((unit) => !unitStatsSearch || unit.unitName.toLowerCase().includes(unitStatsSearch.toLowerCase()))
                    .map((unit) => {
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

      {showImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full">
            <h3 className="text-lg font-bold mb-4">Import Staff from CSV</h3>
            <p className="text-sm text-gray-600 mb-4">
              Upload a CSV file to bulk import staff. Email will be generated as firstname.lastname@ghs.gov.gh
            </p>
            
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800 mb-2">
                  <strong>CSV Format Requirements:</strong>
                </p>
                <ul className="text-sm text-blue-700 list-disc list-inside space-y-1">
                  <li>Required fields: first_name, last_name, dob (YYYY-MM-DD), gender (Male/Female/Other)</li>
                  <li>Optional fields: staff_id, title, middle_name, Staff Grade, Unit, email, incharge (yes/no), marital_status, nationality, nation_id_type, nationa_id_number, ssnit_number, tin_number, profile_photo_url</li>
                  <li>If email is not provided, it will be auto-generated: firstname.lastname@ghs.gov.gh</li>
                  <li>Set incharge to "yes" to make the staff an incharge, otherwise leave blank or "no"</li>
                  <li>Unit must match an existing unit name in the system</li>
                </ul>
                <button
                  onClick={handleDownloadTemplate}
                  className="mt-3 text-sm text-blue-600 hover:text-blue-800 underline"
                >
                  Download CSV Template
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Select CSV File</label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileSelect}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
                {importFile && (
                  <p className="mt-2 text-sm text-gray-600">
                    Selected: {importFile.name}
                  </p>
                )}
              </div>

              {importResult && (
                <div className="bg-gray-50 border rounded-lg p-4">
                  <h4 className="font-semibold mb-2">Import Results:</h4>
                  <div className="space-y-1 text-sm">
                    <p>Total Rows: {importResult.total_rows}</p>
                    <p className="text-green-600">Imported: {importResult.imported}</p>
                    <p className="text-red-600">Skipped: {importResult.skipped}</p>
                    {importResult.errors && importResult.errors.length > 0 && (
                      <div className="mt-2">
                        <p className="font-medium text-red-600">Errors:</p>
                        <ul className="list-disc list-inside text-red-600 max-h-40 overflow-y-auto">
                          {importResult.errors.map((error: string, index: number) => (
                            <li key={index}>{error}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setShowImportModal(false);
                    setImportFile(null);
                    setImportResult(null);
                  }}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
                  disabled={importing}
                >
                  {importResult ? 'Close' : 'Cancel'}
                </button>
                {!importResult && (
                  <button
                    onClick={handleImportStaff}
                    disabled={!importFile || importing}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {importing ? 'Importing...' : 'Import Staff'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {showChangePassword && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-bold mb-4">Change Password</h3>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Current Password</label>
                <input
                  type="password"
                  value={passwordForm.current_password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">New Password</label>
                <input
                  type="password"
                  value={passwordForm.new_password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={passwordForm.confirm_password}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  required
                />
              </div>
              {passwordError && (
                <p className="text-red-600 text-sm">{passwordError}</p>
              )}
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowChangePassword(false);
                    setPasswordForm({ current_password: "", new_password: "", confirm_password: "" });
                    setPasswordError("");
                  }}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
                  disabled={passwordLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition disabled:opacity-50"
                >
                  {passwordLoading ? 'Saving...' : 'Change Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
