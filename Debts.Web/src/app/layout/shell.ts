import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { NotificationsService } from '../core/notifications.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, DatePipe, MatToolbarModule, MatButtonModule, MatCardModule],
  template: `
    <mat-toolbar>
      <span>Debts</span>
      <span class="spacer"></span>
      <span class="user">{{ auth.user()?.name }}</span>
      <button mat-button (click)="logout()">Salir</button>
    </mat-toolbar>

    <div class="layout">
      <main><router-outlet /></main>

      <aside>
        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-card-title>Avisos en vivo</mat-card-title>
            <mat-card-subtitle>{{ notifications.connected() ? 'Conectado' : 'Sin conexión' }}</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            @for (n of notifications.items(); track $index) {
              <p class="notice"><strong>{{ n.at | date: 'HH:mm' }}</strong> {{ n.text }}</p>
            } @empty {
              <p class="muted">Sin avisos por ahora.</p>
            }
          </mat-card-content>
        </mat-card>

        <!-- Fase 3: acá va el panel de chat. -->
        <mat-card appearance="outlined" class="chat-placeholder">
          <mat-card-header><mat-card-title>Chat</mat-card-title></mat-card-header>
          <mat-card-content><p class="muted">Próximamente: preguntale al asistente sobre tus deudas.</p></mat-card-content>
        </mat-card>
      </aside>
    </div>
  `,
  styles: `
    .spacer { flex: 1; }
    .user { font: var(--mat-sys-body-medium); margin-right: 8px; }
    .layout { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 16px; padding: 16px; max-width: 1200px; margin: 0 auto; }
    aside { display: flex; flex-direction: column; gap: 16px; }
    .notice { margin: 8px 0; }
    .muted { color: var(--mat-sys-on-surface-variant); }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
  `,
})
export class Shell implements OnInit, OnDestroy {
  protected readonly auth = inject(AuthService);
  protected readonly notifications = inject(NotificationsService);

  ngOnInit(): void {
    const userId = this.auth.user()?.userId;
    if (userId) this.notifications.connect(userId);
  }

  ngOnDestroy(): void {
    this.notifications.disconnect();
  }

  async logout(): Promise<void> {
    await this.notifications.disconnect();
    await this.auth.logout();
  }
}
