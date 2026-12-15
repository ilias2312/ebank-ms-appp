import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../api.service';
import { ToastService } from '../toast.service';
import { Customer } from '../models';

@Component({
  selector: 'app-customers',
  imports: [FormsModule],
  template: `
    <div class="page-head">
      <div>
        <h2>Clients</h2>
        <p class="sub">{{ customers().length }} client(s) enregistré(s)</p>
      </div>
    </div>

    @if (error()) {
      <div class="error">{{ error() }} <button class="link" (click)="load()">Réessayer</button></div>
    }

    <div class="card">
      <h3>Nouveau client</h3>
      <div class="row">
        <input [(ngModel)]="name" placeholder="Nom complet" (keyup.enter)="add()" />
        <input [(ngModel)]="email" placeholder="Email" type="email" (keyup.enter)="add()" />
        <button (click)="add()" [disabled]="saving()">{{ saving() ? 'Ajout...' : 'Ajouter' }}</button>
      </div>
      @if (formError()) { <p class="field-error">{{ formError() }}</p> }
    </div>

    <div class="card">
      <div class="row" style="margin-bottom:12px">
        <input [ngModel]="search()" (ngModelChange)="search.set($event)"
               placeholder="🔎 Rechercher un client (nom ou email)" />
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Client</th><th>Email</th><th>ID</th></tr></thead>
          <tbody>
            @for (c of filtered(); track c.id) {
              <tr>
                <td>
                  <div class="user-cell">
                    <div class="avatar" [style.background]="color(c.id)">{{ initial(c.name) }}</div>
                    {{ c.name }}
                  </div>
                </td>
                <td>{{ c.email }}</td>
                <td>#{{ c.id }}</td>
              </tr>
            } @empty {
              <tr><td colspan="3" class="empty">
                {{ loading() ? 'Chargement...' : (search() ? 'Aucun résultat' : 'Aucun client') }}
              </td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class Customers {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  customers = signal<Customer[]>([]);
  search = signal('');
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  formError = signal('');
  name = '';
  email = '';

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.customers();
    return this.customers().filter(c =>
      c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q));
  });

  constructor() { this.load(); }

  initial(name: string) { return (name?.trim().charAt(0) || '?').toUpperCase(); }

  color(id?: number) {
    const palette = ['#3b6cf6', '#12a37a', '#d9822b', '#8e5bd6', '#d6457a', '#2b9bd9'];
    return palette[(id ?? 0) % palette.length];
  }

  load() {
    this.loading.set(true);
    this.api.customers().subscribe({
      next: c => { this.customers.set(c); this.error.set(''); this.loading.set(false); },
      error: () => {
        this.error.set('Impossible de charger les clients (gateway ou customer-service arrêtés ?)');
        this.loading.set(false);
      },
    });
  }

  add() {
    const name = this.name.trim();
    const email = this.email.trim();
    if (name.length < 2) { this.formError.set('Le nom doit contenir au moins 2 caractères.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { this.formError.set('Email invalide.'); return; }
    this.formError.set('');
    this.saving.set(true);
    this.api.createCustomer({ name, email }).subscribe({
      next: () => {
        this.name = ''; this.email = '';
        this.saving.set(false);
        this.toast.success(`Client « ${name} » ajouté`);
        this.load();
      },
      error: () => { this.saving.set(false); this.toast.error('Création du client impossible'); },
    });
  }
}
