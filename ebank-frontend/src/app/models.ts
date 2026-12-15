export interface Customer {
  id?: number;
  name: string;
  email: string;
}

export type AccountType = 'CURRENT_ACCOUNT' | 'SAVING_ACCOUNT';

export interface BankAccount {
  accountId?: string;
  balance: number;
  createdAt?: string;
  currency: string;
  type: AccountType;
  customerId: number;
  customer?: Customer;
}
