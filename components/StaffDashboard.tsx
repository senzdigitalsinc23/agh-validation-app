"use client";

import { useEffect, useState } from "react";

export default function StaffDashboard({ user }: { user: any }) {
  const [validations, setValidations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchValidations();
  }, []);

  const fetchValidations = async () => {
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`/api/validations?staffId=${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();
      setValidations(data.validations || []);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching validations:", error);
      setLoading(false);
    }
  };

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const years = [2024, 2025, 2026];

  const getValidationStatus = (month: string, year: number) => {
    const validation = validations.find(
      (v) => v.month === month && v.year === year
    );
    return validation?.validated || false;
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">My Validation Status</h2>
        
        <div className="mb-4 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-gray-700">
            <span className="font-semibold">Unit:</span> {user.unitName}
          </p>
        </div>

        <div className="space-y-6">
          {years.map((year) => (
            <div key={year}>
              <h3 className="text-lg font-semibold text-gray-700 mb-3">{year}</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {months.map((month) => {
                  const isValidated = getValidationStatus(month, year);
                  return (
                    <div
                      key={`${month}-${year}`}
                      className={`p-4 rounded-lg border-2 ${
                        isValidated
                          ? "bg-green-50 border-green-500"
                          : "bg-gray-50 border-gray-300"
                      }`}
                    >
                      <p className="text-sm font-medium text-gray-800">{month}</p>
                      <div className="mt-2 flex items-center gap-2">
                        {isValidated ? (
                          <>
                            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="text-xs text-green-700 font-semibold">
                              Validated
                            </span>
                          </>
                        ) : (
                          <>
                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="text-xs text-gray-500">Pending</span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
