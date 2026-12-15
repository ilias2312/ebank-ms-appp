import { Component, ElementRef, inject, signal, viewChild, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../api.service';

interface Msg { from: 'user' | 'bot'; text: string; time?: string; }

const STORAGE_KEY = 'ebank-chat-history';

@Component({
  selector: 'app-chat',
  imports: [FormsModule],
  template: `
    <div class="row" style="justify-content:space-between">
      <div>
        <h2>Assistant IA</h2>
        <p class="sub">Interrogez vos clients et comptes en langage naturel (Spring AI + MCP)</p>
      </div>
      @if (messages().length > 0) {
        <button class="chip" (click)="clear()">Nouvelle conversation</button>
      }
    </div>

    <div class="card">
      <div class="chat-head">
        <div class="bot-avatar">🤖</div>
        <div><strong>Assistant eBank</strong><br><span class="status">En ligne</span></div>
      </div>
      @if (messages().length === 0) {
        <div class="chips">
          @for (s of suggestions; track s) { <button class="chip" (click)="ask(s)">{{ s }}</button> }
        </div>
      }
      <div class="chat-box" #box>
        @for (m of messages(); track $index) {
          <div class="bubble-row" [class.user]="m.from === 'user'" [class.bot]="m.from === 'bot'">
            <div class="avatar">{{ m.from === 'user' ? 'Moi' : 'IA' }}</div>
            <div class="bubble-wrap">
              <div class="bubble" [innerHTML]="format(m.text)"></div>
              @if (m.time) { <div class="time">{{ m.time }}</div> }
            </div>
          </div>
        }
        @if (loading()) {
          <div class="bubble-row bot"><div class="avatar">IA</div>
            <div class="bubble typing"><span></span><span></span><span></span></div></div>
        }
      </div>
      <div class="row" style="margin-top:14px">
        <input [(ngModel)]="input" (keyup.enter)="send()" placeholder="Posez votre question..." />
        <button (click)="send()" [disabled]="loading()">Envoyer</button>
      </div>
    </div>
  `,
})
export class Chat {
  private api = inject(ApiService);
  box = viewChild<ElementRef<HTMLElement>>('box');
  messages = signal<Msg[]>(this.load());
  loading = signal(false);
  input = '';
  suggestions = [
    'Donne-moi la liste des clients',
    'Quels sont les comptes de Mohamed et son solde total ?',
    'Crée un client Sara avec l\'email sara@test.com',
  ];

  constructor() {
    effect(() => {
      this.save(this.messages());
    });
    effect(() => {
      this.messages(); this.loading();
      setTimeout(() => { const el = this.box()?.nativeElement; if (el) el.scrollTop = el.scrollHeight; });
    });
  }

  private load(): Msg[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : [];
      return Array.isArray(data) ? data : [];
    } catch { return []; }
  }

  private save(msgs: Msg[]) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(msgs)); } catch { /* stockage indisponible */ }
  }

  clear() { this.messages.set([]); }

  format(t: string) {
    const esc = t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const inline = (x: string) => x
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`(.+?)`/g, '<code>$1</code>');
    let html = '';
    let list: 'ul' | 'ol' | null = null;
    const close = () => { if (list) { html += `</${list}>`; list = null; } };
    for (const line of esc.split('\n')) {
      const ul = /^\s*[-*•]\s+(.*)$/.exec(line);
      const ol = /^\s*\d+\.\s+(.*)$/.exec(line);
      const m = ul ?? ol;
      if (m) {
        const kind = ul ? 'ul' : 'ol';
        if (list !== kind) { close(); html += `<${kind}>`; list = kind; }
        html += `<li>${inline(m[1])}</li>`;
      } else {
        close();
        if (line.trim()) html += `<p>${inline(line)}</p>`;
      }
    }
    close();
    return html;
  }

  private now() { return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }

  ask(text: string) { this.input = text; this.send(); }

  send() {
    const text = this.input.trim();
    if (!text || this.loading()) return;
    this.messages.update(m => [...m, { from: 'user', text, time: this.now() }]);
    this.input = '';
    this.loading.set(true);
    this.api.chat(text).subscribe({
      next: r => { this.messages.update(m => [...m, { from: 'bot', text: r, time: this.now() }]); this.loading.set(false); },
      error: () => {
        this.messages.update(m => [...m, { from: 'bot', text: 'Erreur : agent IA injoignable (vérifiez ai-agent et la clé API).', time: this.now() }]);
        this.loading.set(false);
      },
    });
  }
}
