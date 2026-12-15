import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BankAccount, Customer } from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private gw = '/gateway';

  customers() {
    return this.http.get<Customer[]>(`${this.gw}/customer-service/customers`);
  }
  createCustomer(c: Customer) {
    return this.http.post<Customer>(`${this.gw}/customer-service/customers`, c);
  }

  accounts() {
    return this.http.get<BankAccount[]>(`${this.gw}/account-service/accounts`);
  }
  accountsByCustomer(id: number) {
    return this.http.get<BankAccount[]>(`${this.gw}/account-service/accounts/customer/${id}`);
  }
  createAccount(a: BankAccount) {
    return this.http.post<BankAccount>(`${this.gw}/account-service/accounts`, a);
  }

  chat(message: string) {
    return this.http.post('/agent/chat', { message }, { responseType: 'text' });
  }
}
