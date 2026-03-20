import { User, Staff, Validation, Unit } from './types';
import bcrypt from 'bcryptjs';

// In-memory database (replace with real database in production)
export const users: User[] = [
  {
    id: '1',
    email: 'admin@hospital.com',
    password: bcrypt.hashSync('admin123', 10),
    name: 'Admin User',
    role: 'admin',
  },
  {
    id: '2',
    email: 'hr@hospital.com',
    password: bcrypt.hashSync('hr123', 10),
    name: 'HR Manager',
    role: 'hr',
  },
  {
    id: '3',
    email: 'incharge@hospital.com',
    password: bcrypt.hashSync('incharge123', 10),
    name: 'Unit Incharge',
    role: 'unit_incharge',
    unitId: 'unit1',
    unitName: 'Emergency Unit',
  },
  {
    id: '4',
    email: 'accountant@hospital.com',
    password: bcrypt.hashSync('accountant123', 10),
    name: 'Accountant',
    role: 'accountant',
  },
  {
    id: '5',
    email: 'staff1@hospital.com',
    password: bcrypt.hashSync('staff123', 10),
    name: 'John Doe',
    role: 'staff',
    unitId: 'unit1',
    unitName: 'Emergency Unit',
  },
  {
    id: '6',
    email: 'staff2@hospital.com',
    password: bcrypt.hashSync('staff123', 10),
    name: 'Jane Smith',
    role: 'staff',
    unitId: 'unit1',
    unitName: 'Emergency Unit',
  },
];

export const units: Unit[] = [
  { id: 'unit1', name: 'Emergency Unit', inchargeId: '3' },
  { id: 'unit2', name: 'ICU', inchargeId: undefined },
  { id: 'unit3', name: 'Pediatrics', inchargeId: undefined },
  { id: 'unit4', name: 'Cardiology', inchargeId: undefined },
  { id: 'unit5', name: 'Neurology', inchargeId: undefined },
  { id: 'unit6', name: 'Orthopedics', inchargeId: undefined },
  { id: 'unit7', name: 'Oncology', inchargeId: undefined },
  { id: 'unit8', name: 'Radiology', inchargeId: undefined },

];

export const validations: Validation[] = [];

// Helper functions
export function findUserByEmail(email: string): User | undefined {
  return users.find(u => u.email === email);
}

export function findUserById(id: string): User | undefined {
  return users.find(u => u.id === id);
}

export function getStaffByUnit(unitId: string): Staff[] {
  return users
    .filter(u => u.unitId === unitId && u.role === 'staff')
    .map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      unitId: u.unitId!,
      unitName: u.unitName!,
      role: u.role,
    }));
}

export function getAllStaff(): Staff[] {
  return users
    .filter(u => u.role === 'staff')
    .map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      unitId: u.unitId!,
      unitName: u.unitName!,
      role: u.role,
    }));
}

export function getValidation(staffId: string, month: string, year: number): Validation | undefined {
  return validations.find(v => v.staffId === staffId && v.month === month && v.year === year);
}

export function getValidationsByMonth(month: string, year: number): Validation[] {
  return validations.filter(v => v.month === month && v.year === year);
}

export function createValidation(validation: Validation): void {
  validations.push(validation);
}

export function updateValidation(id: string, updates: Partial<Validation>): void {
  const index = validations.findIndex(v => v.id === id);
  if (index !== -1) {
    validations[index] = { ...validations[index], ...updates };
  }
}
