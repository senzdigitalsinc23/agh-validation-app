export type UserRole = 'admin' | 'hr' | 'unit_incharge' | 'accountant' | 'staff';

export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  unitId?: string;
  unitName?: string;
}

export interface Staff {
  id: string;
  name: string;
  email: string;
  unitId: string;
  unitName: string;
  role: UserRole;
}

export interface Validation {
  id: string;
  staffId: string;
  month: string;
  year: number;
  validated: boolean;
  validatedBy?: string;
  validatedAt?: string;
}

export interface Unit {
  id: string;
  name: string;
  inchargeId?: string;
}
