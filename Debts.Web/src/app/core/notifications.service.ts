import { Injectable, signal } from '@angular/core';
import { HubConnection, HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { Subject } from 'rxjs';

export interface LiveNotification {
  kind: 'created' | 'settled' | 'compensated' | 'score';
  text: string;
  at: Date;
}

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private connection: HubConnection | null = null;

  readonly items = signal<LiveNotification[]>([]);
  readonly connected = signal(false);
  /** Emite cuando llega un evento que cambia deudas o score, para recargar la pantalla. */
  readonly changed = new Subject<void>();

  async connect(userId: string): Promise<void> {
    if (this.connection) return;

    this.connection = new HubConnectionBuilder()
      .withUrl('/hubs/notifications')
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    this.connection.on('CreditScoreUpdated', (data: { score: number; rating: string }) =>
      this.push('score', `Tu score cambió a ${data.score} (${data.rating}).`),
    );
    this.connection.on('DebtCreated', () => this.push('created', 'Se registró una deuda nueva.'));
    this.connection.on('DebtSettled', () => this.push('settled', 'Se registró el saldo de una deuda.'));
    this.connection.on('DebtCompensated', (data: { reason: string }) =>
      this.push('compensated', `Se anuló una deuda: ${data.reason}`),
    );
    this.connection.onreconnected(() => this.connection?.invoke('JoinUserGroup', userId));
    this.connection.onclose(() => this.connected.set(false));

    try {
      await this.connection.start();
      await this.connection.invoke('JoinUserGroup', userId);
      this.connected.set(true);
    } catch {
      this.connected.set(false);
    }
  }

  async disconnect(): Promise<void> {
    await this.connection?.stop();
    this.connection = null;
    this.items.set([]);
    this.connected.set(false);
  }

  private push(kind: LiveNotification['kind'], text: string): void {
    this.items.update((list) => [{ kind, text, at: new Date() }, ...list].slice(0, 20));
    this.changed.next();
  }
}