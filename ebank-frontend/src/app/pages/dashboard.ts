import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../api.service';
import { BankAccount, Customer } from '../models';

@Component({
  selector: 'app-dashboard',
  imports: [DecimalPipe, RouterLink],
  template: `
    <div class="page-head">
      <div>
        <h2>Bonjour 👋</h2>
        <p class="sub">Voici la situation de votre banque aujourd'hui</p>
      </div>
      <button class="btn-ghost" (click)="load()" [disabled]="loading()">↻ Actualiser</button>
    </div>

    @if (error()) {
      <div class="error">{{ error() }} <button class="link" (click)="load()">Réessayer</button></div>
    }

    <div class="hero">
      <div>
        <div class="hero-label">Solde total</div>
        <div class="hero-amount">{{ total() | number: '1.2-2' }} <small>MAD</small></div>
        <div class="hero-sub">{{ accounts().length }} compte(s) · {{ customers().length }} client(s)</div>
      </div>
      <div class="hero-actions">
        <a class="hero-btn" routerLink="/accounts">+ Ouvrir un compte</a>
        <a class="hero-btn ghost" routerLink="/chat">🤖 Demander à l'IA</a>
      </div>
    </div>

    <div class="kpis">
      <div class="kpi"><div class="label">Clients</div>
        <div class="value" [class.skeleton]="loading()">{{ customers().length }}</div></div>
      <div class="kpi"><div class="label">Comptes courants</div>
        <div class="value" [class.skeleton]="loading()">{{ currentCount() }}</div></div>
      <div class="kpi"><div class="label">Comptes épargne</div>
        <div class="value" [class.skeleton]="loading()">{{ savingCount() }}</div></div>
      <div class="kpi"><div class="label">Solde moyen</div>
        <div class="value" [class.skeleton]="loading()">{{ average() | number: '1.0-0' }} MAD</div></div>
    </div>

    <h3 style="margin:0 0 14px">Mes comptes</h3>
    <div class="cards-grid">
      @for (a of accounts(); track a.accountId) {
        <div class="bank-card" [class.saving]="a.type === 'SAVING_ACCOUNT'">
          <div class="bc-top">
            <span>{{ a.type === 'CURRENT_ACCOUNT' ? 'Compte courant' : 'Compte épargne' }}</span>
            <span class="bc-chip"></span>
          </div>
          <div class="bc-number">•••• •••• {{ last4(a) }}</div>
          <div class="bc-bottom">
            <div><small>Titulaire</small>{{ a.customer?.name ?? ('Client #' + a.customerId) }}</div>
            <div class="bc-balance">{{ a.balance | number: '1.2-2' }} {{ a.currency }}</div>
          </div>
        </div>
      } @empty {
        <div class="card empty" style="grid-column:1/-1">{{ loading() ? 'Chargement...' : 'Aucun compte' }}</div>
      }
    </div>

    <div class="grid-2">
      <div class="card">
        <h3>Solde par client</h3>
        @for (b of balances(); track b.name) {
          <div class="bar-row">
            <div>{{ b.name }}</div>
            <div class="bar-track"><div class="bar-fill" [style.width.%]="b.pct"></div></div>
            <div class="bar-value">{{ b.total | number: '1.0-0' }}</div>
          </div>
        } @empty {
          <div class="empty">{{ loading() ? 'Chargement...' : 'Aucune donnée' }}</div>
        }
      </div>

      <div class="card">
        <h3>Répartition des soldes</h3>
        <div class="donut-wrap">
          <div class="donut" [style.--p]="currentPct()"></div>
          <div class="legend">
            <div><i style="background:var(--primary)"></i>Courant · {{ currentPct() | number: '1.0-0' }} %</div>
            <div><i style="background:var(--accent)"></i>Épargne · {{ 100 - currentPct() | number: '1.0-0' }} %</div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class Dashboard {
  private api = inject(ApiService);
  customers = signal<Customer[]>([]);
  accounts = signal<BankAccount[]>([]);
  loading = signal(true);
  error = signal('');

  total = computed(() => this.accounts().reduce((s, a) => s + a.balance, 0));
  currentCount = computed(() => this.accounts().filter(a => a.type === 'CURRENT_ACCOUNT').length);
  savingCount = computed(() => this.accounts().filter(a => a.type === 'SAVING_ACCOUNT').length);
  average = computed(() => (this.accounts().length ? this.total() / this.accounts().length : 0));
  currentPct = computed(() => {
    const t = this.total();
    if (!t) return 50;
    const cur = this.accounts().filter(a => a.type === 'CURRENT_ACCOUNT').reduce((s, a) => s + a.balance, 0);
    return (cur / t) * 100;
  });
  balances = computed(() => {
    const map = new Map<string, number>();
    for (const a of this.accounts()) {
      const name = a.customer?.name ?? `Client #${a.customerId}`;
      map.set(name, (map.get(name) ?? 0) + a.balance);
    }
    const rows = [...map.entries()].map(([name, total]) => ({ name, total }));
    const max = Math.max(1, ...rows.map(r => r.total));
    return rows.sort((x, y) => y.total - x.total).map(r => ({ ...r, pct: (r.total / max) * 100 }));
  });

  constructor() { this.load(); }

  last4(a: BankAccount) { return (a.accountId ?? '0000').replace(/-/g, '').slice(-4).toUpperCase(); }

  load() {
    this.loading.set(true);
    forkJoin({ c: this.api.customers(), a: this.api.accounts() }).subscribe({
      next: ({ c, a }) => {
        this.customers.set(c);
        this.accounts.set(a);
        this.error.set('');
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Services injoignables : vérifiez la gateway, customer-service et account-service.');
        this.loading.set(false);
      },
    });
  }
}
