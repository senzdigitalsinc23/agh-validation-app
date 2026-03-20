"use client";

import { useEffect, useState } from "react";
import { getCurrentMonth, getCurrentYear } from "@/lib/utils";

interface Staff {
  id: string;
  name: string;
  email: string;
  unitName: string;
}

export default function AccountantDashboard({ user }: { user: any }) {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [validations, setValidations] = useState<any[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<Set<string>>(new Set());
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [selectedYear, setSelectedYear] = useState(getCurrentYear());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [selectedMonth, selectedYear]);

  const fetchData = async () => {
    const token = localStorage.getItem("token");

    try {
      const [staffRes, validationsRes] = await Promise.all([
        fetch("/api/staff", { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/validations?month=${selectedMonth}&year=${selectedYear}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const staffData = await staffRes.json();
      const validationsData = await validationsRes.json();

      setStaff(staffData.staff || []);
      setValidations(validationsData.validations || []);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching data:", error);
      setLoading(false);
    }
  };

  const handleValidate = async (staffIds: string[]) => {
    const token = localStorage.getItem("token");

    try {
      const response = await fetch("/api/validations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          staffIds,
          month: selectedMonth,
          year: selectedYear,
        }),
      });

      if (response.ok) {
        setSelectedStaff(new Set());
        fetchData();
      }
    } catch (error) {
      console.error("Error validating staff:", error);
    }
  };

  const toggleStaff = (staffId: string) => {
    const newSelected = new Set(selectedStaff);
    if (newSelected.has(staffId)) {
      newSelected.delete(staffId);
    } else {
      newSelected.add(staffId);
    }
    setSelectedStaff(newSelected);
  };

  const toggleAll = () => {
    const unvalidatedStaff = staff.filter((s) => 
      !validations.some((v) => v.staffId === s.id && v.validated)
    );
    
    if (selectedStaff.size === unvalidatedStaff.length) {
      setSelectedStaff(new Set());
    } else {
      setSelectedStaff(new Set(unvalidatedStaff.map((s) => s.id)));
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Total Staff</p>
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
              <p className="text-gray-500 text-sm">Validated Staff</p>
              <p className="text-3xl font-bold text-gray-800">{validatedStaff.length}</p>
            </div>
            <svg className="w-12 h-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Staff Validation for {selectedMonth} {selectedYear}</h2>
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

        <div className="mb-4 flex gap-4">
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
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedStaff.size > 0 && selectedStaff.size === staff.filter((s) => !validations.some((v) => v.staffId === s.id && v.validated)).length}
                    onChange={toggleAll}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Unit</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {staff.map((s) => {
                const isValidated = validations.some((v) => v.staffId === s.id && v.validated);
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
                    <td className="px-6 py-4 text-sm text-gray-600">{s.unitName}</td>
                    <td className="px-6 py-4">
                      {isValidated ? (
                        <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                          Validated
                        </span>
                      ) : (
                        <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-semibold">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {!isValidated && (
                        <button
                          onClick={() => handleValidate([s.id])}
                          className="px-4 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition"
                        >
                          Validate
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {staff.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No staff found
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
