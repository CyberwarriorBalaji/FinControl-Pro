export type TransactionType = 'income' | 'rent' | 'expense';
export type UserRole = 'admin' | 'user';
export type Language = 'en' | 'ta';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  user_email: string | null;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  occurred_on: string;
  notes: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_email: string;
  action: string;
  details: string | null;
  created_at: string;
}

export interface SystemSettings {
  id: number;
  rent_percentage: number;
  updated_at: string;
  updated_by: string | null;
}

export interface FinanceSummary {
  totalIncome: number;
  totalRent: number;
  totalExpense: number;
  calculatedRent: number;
  rentPercentage: number;
  balance: number;
  count: number;
}
