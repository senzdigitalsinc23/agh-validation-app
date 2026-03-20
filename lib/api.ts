const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
// Server-side calls (Next.js API routes) use the internal Docker service name
const INTERNAL_API_URL = process.env.INTERNAL_API_URL || API_URL;
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || 'your-api-key-change-this';

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  [key: string]: any;
}

export class ApiClient {
  private baseUrl: string;
  private apiKey: string;

  constructor() {
    // Use internal URL for server-side (Node.js), public URL for browser
    this.baseUrl = typeof window === 'undefined' ? INTERNAL_API_URL : API_URL;
    this.apiKey = API_KEY;
  }

  private handleUnauthorized(): void {
    // Clear token and redirect to login
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
  }

  private async handleResponse(response: Response): Promise<any> {
    // Check for 401 Unauthorized
    if (response.status === 401) {
      this.handleUnauthorized();
      throw new Error('Session expired. Please login again.');
    }

    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const error = await response.json();
        throw new Error(error.message || `HTTP ${response.status}`);
      } else {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
    }

    return response.json();
  }

  private getHeaders(token?: string): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'X-API-Key': this.apiKey,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  async login(email: string, password: string): Promise<ApiResponse> {
    try {
      const url = `${this.baseUrl}/validation/auth/login`;
      console.log('Calling API:', url);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ email, password }),
      });

      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      console.log('Response data:', data);
      return data;
    } catch (error) {
      console.error('Fetch error in login:', error);
      throw error;
    }
  }

  async getMe(token: string): Promise<ApiResponse> {
    const response = await fetch(`${this.baseUrl}/validation/auth/me`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    return this.handleResponse(response);
  }

  async getStaff(token: string, filters?: {
    unit?: number;
    department?: number;
    status?: 'At Post' | 'Not At Post' | 'Not Validated' | 'Validated';
    month?: string;
    year?: number;
    page?: number;
    perPage?: number;
    search?: string;
  }): Promise<ApiResponse> {
    let url = `${this.baseUrl}/validation/staff`;
    
    if (filters) {
      const params = new URLSearchParams();
      if (filters.unit) params.append('unit', filters.unit.toString());
      if (filters.department) params.append('department', filters.department.toString());
      if (filters.status) params.append('status', filters.status);
      if (filters.month) params.append('month', filters.month);
      if (filters.year) params.append('year', filters.year.toString());
      if (filters.page) params.append('page', filters.page.toString());
      if (filters.perPage) params.append('perPage', filters.perPage.toString());
      if (filters.search) params.append('search', filters.search);
      
      const queryString = params.toString();
      if (queryString) url += `?${queryString}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    return this.handleResponse(response);
  }

  async createStaff(token: string, data: {
    name: string;
    email: string;
    password: string;
    unitId: number;
    role?: string;
  }): Promise<ApiResponse> {
    const response = await fetch(`${this.baseUrl}/validation/staff`, {
      method: 'POST',
      headers: this.getHeaders(token),
      body: JSON.stringify(data),
    });

    return this.handleResponse(response);
  }

  async getUnits(token: string): Promise<ApiResponse> {
    const response = await fetch(`${this.baseUrl}/validation/units`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    return this.handleResponse(response);
  }

  async createUnit(token: string, data: {
    name: string;
    description?: string;
  }): Promise<ApiResponse> {
    const response = await fetch(`${this.baseUrl}/validation/units`, {
      method: 'POST',
      headers: this.getHeaders(token),
      body: JSON.stringify(data),
    });

    return this.handleResponse(response);
  }

  async getValidations(token: string, month: string, year: number): Promise<ApiResponse> {
    const response = await fetch(
      `${this.baseUrl}/validations?month=${encodeURIComponent(month)}&year=${year}`,
      {
        method: 'GET',
        headers: this.getHeaders(token),
      }
    );

    return this.handleResponse(response);
  }

  async validateStaff(token: string, data: {
    staffIds: number[];
    month: string;
    year: number;
    validationStatus: 'At Post' | 'Not At Post';
    comments?: string;
  }): Promise<ApiResponse> {
    const response = await fetch(`${this.baseUrl}/validations`, {
      method: 'POST',
      headers: this.getHeaders(token),
      body: JSON.stringify(data),
    });

    return this.handleResponse(response);
  }

  async cancelValidation(token: string, data: {
    staffIds: number[];
    month: string;
    year: number;
  }): Promise<ApiResponse> {
    const response = await fetch(`${this.baseUrl}/validations`, {
      method: 'DELETE',
      headers: this.getHeaders(token),
      body: JSON.stringify(data),
    });

    return this.handleResponse(response);
  }

  async getDepartments(token: string): Promise<ApiResponse> {
    const response = await fetch(`${this.baseUrl}/validation/departments`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    return this.handleResponse(response);
  }

  async getUnitStatistics(token: string, month: string, year: number): Promise<ApiResponse> {
    const response = await fetch(
      `${this.baseUrl}/validations/unit-statistics?month=${encodeURIComponent(month)}&year=${year}`,
      {
        method: 'GET',
        headers: this.getHeaders(token),
      }
    );

    return this.handleResponse(response);
  }

  async exportValidations(token: string, month: string, year: number, format: 'csv' | 'excel' | 'pdf' = 'csv'): Promise<Blob> {
    const response = await fetch(
      `${this.baseUrl}/validations/export?month=${encodeURIComponent(month)}&year=${year}&format=${format}`,
      {
        method: 'GET',
        headers: this.getHeaders(token),
      }
    );

    if (response.status === 401) {
      this.handleUnauthorized();
      throw new Error('Session expired. Please login again.');
    }

    if (!response.ok) {
      throw new Error('Failed to export validations');
    }

    return response.blob();
  }

  async setValidationPeriod(token: string, data: {
    month: string;
    year: number;
    startDate: string;
    endDate: string;
    startTime?: string;
    endTime?: string;
  }): Promise<ApiResponse> {
    const response = await fetch(`${this.baseUrl}/validation/settings`, {
      method: 'POST',
      headers: this.getHeaders(token),
      body: JSON.stringify(data),
    });

    return this.handleResponse(response);
  }

  async getValidationPeriod(token: string, month: string, year: number): Promise<ApiResponse> {
    const response = await fetch(
      `${this.baseUrl}/validation/settings?month=${encodeURIComponent(month)}&year=${year}`,
      {
        method: 'GET',
        headers: this.getHeaders(token),
      }
    );

    // Return null settings if not found (404)
    if (response.status === 404) {
      return { success: false, settings: null };
    }

    return this.handleResponse(response);
  }

  async checkValidationAllowed(token: string, month: string, year: number): Promise<ApiResponse> {
    const response = await fetch(
      `${this.baseUrl}/validation/settings/check?month=${encodeURIComponent(month)}&year=${year}`,
      {
        method: 'GET',
        headers: this.getHeaders(token),
      }
    );

    return this.handleResponse(response);
  }

  async changePassword(token: string, data: {
    current_password: string;
    new_password: string;
    confirm_password: string;
  }): Promise<ApiResponse> {
    const response = await fetch(`${this.baseUrl}/validation/auth/change-password`, {
      method: 'POST',
      headers: this.getHeaders(token),
      body: JSON.stringify(data),
    });
    return this.handleResponse(response);
  }

  async importStaff(token: string, file: File): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const headers: HeadersInit = {
      'X-API-Key': this.apiKey,
      'Authorization': `Bearer ${token}`,
    };

    const response = await fetch(`${this.baseUrl}/staff/import`, {
      method: 'POST',
      headers: headers,
      body: formData,
    });

    console.log('Response: ' + response);
    

    if (response.status === 401) {
      this.handleUnauthorized();
      throw new Error('Session expired. Please login again.');
    }

    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to import staff');
      } else {
        const errorText = await response.text();
        console.error('Import error response:', errorText);
        throw new Error(`Failed to import staff: ${response.status} ${response.statusText}`);
      }
    }

    return response.json();
  }

  async importStaffDebug(token: string, file: File): Promise<ApiResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const headers: HeadersInit = {
      'X-API-Key': this.apiKey,
      'Authorization': `Bearer ${token}`,
    };

    const response = await fetch(`${this.baseUrl}/staff/import?debug=1`, {
      method: 'POST',
      headers: headers,
      body: formData,
    });

    if (response.status === 401) {
      this.handleUnauthorized();
      throw new Error('Session expired. Please login again.');
    }

    if (!response.ok) {
      throw new Error(`Debug request failed: ${response.status}`);
    }

    return response.json();
  }

  async downloadImportTemplate(token: string): Promise<Blob> {
    const response = await fetch(`${this.baseUrl}/staff/import/template`, {
      method: 'GET',
      headers: this.getHeaders(token),
    });

    if (response.status === 401) {
      this.handleUnauthorized();
      throw new Error('Session expired. Please login again.');
    }

    if (!response.ok) {
      throw new Error('Failed to download template');
    }

    return response.blob();
  }
}

export const apiClient = new ApiClient();
