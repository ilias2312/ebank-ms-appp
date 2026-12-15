import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../api.service';
import { ToastService } from '../toast.service';
import { AccountType, BankAccount, Customer } from '../models';

@Component({
  selector: 'app-accounts',
  imports: [FormsModule, DatePipe, DecimalPipe],
  template: `
    <div class="page-head">
      <div>
        <h2>Comptes</h2>
        <p class="sub">{{ accounts().length }} compte(s) · total {{ total() | number: '1.2-2' }} MAD</p>
      </div>
    </div>

    @if (error()) {
      <div class="error">{{ error() }} <button class="link" (click)="load()">Réessayer</button></div>
    }

    <div class="card">
      <h3>Nouveau compte</h3>
      <div class="row">
        <select [(ngModel)]="newCustomerId">
          <option [ngValue]="null">Client...</option>
          @for (c of customers(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
        </select>
        <select [(ngModel)]="type">
          <option value="CURRENT_ACCOUNT">Compte courant</option>
          <option value="SAVING_ACCOUNT">Compte épargne</option>
        </select>
        <input type="number" min="0" [(ngModel)]="balance" placeholder="Solde initial" />
        <input [(ngModel)]="currency" placeholder="Devise" style="max-width:100px" maxlength="3" />
        <button (click)="add()" [disabled]="saving()">{{ saving() ? 'Création...' : 'Créer' }}</button>
      </div>
      @if (formError()) { <p class="field-error">{{ formError() }}</p> }
    </div>

    <div class="card">
      <div class="row" style="margin-bottom:12px">
        <strong>Filtrer :</strong>
        <select [ngModel]="filterId" (ngModelChange)="onFilter($event)">
          <option [ngValue]="null">Tous les clients</option>
          @for (c of customers(); track c.id) { <option [ngValue]="c.id">{{ c.name }}</option> }
        </select>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Client</th><th>Type</th><th>Solde</th><th>Création</th></tr></thead>
          <tbody>
            @for (a of accounts(); track a.accountId) {
              <tr>
                <td>{{ a.customer?.name }}</td>
                <td><span class="badge" [class.current]="a.type === 'CURRENT_ACCOUNT'"
                      [class.saving]="a.type === 'SAVING_ACCOUNT'">
                  {{ a.type === 'CURRENT_ACCOUNT' ? 'Courant' : 'Épargne' }}</span></td>
                <td class="amount">{{ a.balance | number: '1.2-2' }} {{ a.currency }}</td>
                <td>{{ a.createdAt | date: 'dd/MM/yyyy' }}</td>
              </tr>
            } @empty {
              <tr><td colspan="4" class="empty">{{ loading() ? 'Chargement...' : 'Aucun compte' }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class Accounts {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  accounts = signal<BankAccount[]>([]);
  customers = signal<Customer[]>([]);
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  formError = signal('');

  filterId: number | null = null;
  balance = 0;
  currency = 'MAD';
  type: AccountType = 'CURRENT_ACCOUNT';
  newCustomerId: number | null = null;

  total = computed(() => this.accounts().reduce((s, a) => s + a.balance, 0));

  constructor() {
    this.api.customers().subscribe({
      next: c => this.customers.set(c),
      error: () => this.error.set('Impossible de charger les clients'),
    });
    this.load();
  }

  onFilter(id: number | null) { this.filterId = id; this.load(); }

  load() {
    this.loading.set(true);
    const req = this.filterId == null ? this.api.accounts() : this.api.accountsByCustomer(this.filterId);
    req.subscribe({
      next: a => { this.accounts.set(a); this.error.set(''); this.loading.set(false); },
      error: () => {
        this.error.set('Impossible de charger les comptes (account-service ou gateway arrêtés ?)');
        this.loading.set(false);
      },
    });
  }

  add() {
    if (this.newCustomerId == null) { this.formError.set('Choisissez un client.'); return; }
    if (!(this.balance >= 0)) { this.formError.set('Le solde initial doit être positif.'); return; }
    const currency = this.currency.trim().toUpperCase();
    if (currency.length !== 3) { this.formError.set('La devise doit contenir 3 lettres (ex. MAD).'); return; }
    this.formError.set('');
    this.saving.set(true);
    this.api.createAccount({
      balance: this.balance, currency, type: this.type,
      customerId: this.newCustomerId, createdAt: new Date().toISOString().slice(0, 10),
    }).subscribe({
      next: () => {
        this.balance = 0;
        this.saving.set(false);
        this.toast.success('Compte créé');
        this.load();
      },
      error: () => { this.saving.set(false); this.toast.error('Création du compte impossible'); },
    });
  }
}
