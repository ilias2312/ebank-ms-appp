import { Routes } from '@angular/router';
import { Dashboard } from './pages/dashboard';
import { Chat } from './pages/chat';
import { Customers } from './pages/customers';
import { Accounts } from './pages/accounts';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: Dashboard },
  { path: 'chat', component: Chat },
  { path: 'customers', component: Customers },
  { path: 'accounts', component: Accounts },
];
