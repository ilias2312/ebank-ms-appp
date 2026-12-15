import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="layout">
      <aside class="sidebar">
        <div class="brand"><span>€</span> eBank</div>
        <div class="nav-title">Menu</div>
        <nav>
          <a routerLink="/dashboard" routerLinkActive="active">📊 Tableau de bord</a>
          <a routerLink="/accounts" routerLinkActive="active">💳 Mes comptes</a>
          <a routerLink="/customers" routerLinkActive="active">👥 Clients</a>
          <a routerLink="/chat" routerLinkActive="active">🤖 Assistant IA</a>
        </nav>
        <div class="side-promo">
          <strong>Besoin d'aide ?</strong>
          Posez vos questions en langage naturel à l'assistant IA.
          <a routerLink="/chat">Discuter</a>
        </div>
        <div class="side-foot">Micro-services · Spring AI · MCP</div>
      </aside>

      <div class="main">
        <header class="topbar">
          <div class="date">{{ today }}</div>
          <div class="profile">
            <span class="status">Services en ligne</span>
            <div class="who">Administrateur<small>eBank Agence Centrale</small></div>
            <div class="avatar">AD</div>
          </div>
        </header>
        <main class="content"><router-outlet /></main>
      </div>
    </div>

    <div class="toasts" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class.error]="t.kind === 'error'" (click)="toast.dismiss(t.id)">
          {{ t.kind === 'error' ? '⚠️' : '✅' }} {{ t.text }}
        </div>
      }
    </div>
  `,
})
export class App {
  toast = inject(ToastService);
  today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
