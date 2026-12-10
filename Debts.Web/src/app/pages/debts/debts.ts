import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { firstValueFrom } from 'rxjs';
import { DebtsService } from '../../core/debts.service';
import { CreditScore, Debt, errorMessage } from '../../core/models';
import { NotificationsService } from '../../core/notifications.service';

@Component({
  selector: 'app-debts',
  imports: [
    CurrencyPipe, DatePipe, ReactiveFormsModule, MatCardModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatTableModule, MatChipsModule,
  ],
  template: `
    <section class="top">
      <mat-card appearance="outlined">
        <mat-card-header><mat-card-title>Mi score</mat-card-title></mat-card-header>
        <mat-card-content>
          @if (score(); as s) {
            @if (s.hasHistory) {
              <p class="score">{{ s.score }} <span>{{ s.rating }}</span></p>
              <p class="muted">{{ s.activeDebts }} activas · {{ s.settledDebts }} saldadas</p>
            } @else {
              <p class="score">Sin historial</p>
              <p class="muted">Tu primera deuda se registra sin evaluar el score.</p>
            }
          } @else {
            <p class="muted">No se pudo cargar el score.</p>
          }
        </mat-card-content>
      </mat-card>

      <mat-card appearance="outlined">
        <mat-card-header><mat-card-title>Registrar deuda</mat-card-title></mat-card-header>
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="create()">
            <mat-form-field appearance="outline">
              <mat-label>Monto</mat-label>
              <input matInput type="number" min="1" formControlName="amount" />
            </mat-form-field>
            <button mat-flat-button type="submit" [disabled]="form.invalid || busy()">Registrar</button>
          </form>
        </mat-card-content>
      </mat-card>
    </section>

    <mat-card appearance="outlined">
      <mat-card-header><mat-card-title>Mis deudas</mat-card-title></mat-card-header>
      <mat-card-content>
        @if (debts().length === 0) {
          <p class="muted">Todavía no tenés deudas registradas.</p>
        } @else {
          <table mat-table [dataSource]="debts()">
            <ng-container matColumnDef="createdAt">
              <th mat-header-cell *matHeaderCellDef>Fecha</th>
              <td mat-cell *matCellDef="let d">{{ d.createdAt | date: 'dd/MM/yyyy' }}</td>
            </ng-container>
            <ng-container matColumnDef="amount">
              <th mat-header-cell *matHeaderCellDef>Monto</th>
              <td mat-cell *matCellDef="let d">{{ d.amount | currency: 'COP' : 'symbol-narrow' : '1.0-0' }}</td>
            </ng-container>
            <ng-container matColumnDef="negotiatedAmount">
              <th mat-header-cell *matHeaderCellDef>Negociado</th>
              <td mat-cell *matCellDef="let d">
                {{ d.negotiatedAmount === null ? '—' : (d.negotiatedAmount | currency: 'COP' : 'symbol-narrow' : '1.0-0') }}
              </td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Estado</th>
              <td mat-cell *matCellDef="let d">
                <mat-chip [highlighted]="d.isSettled">{{ d.isSettled ? 'Saldada' : 'Activa' }}</mat-chip>
              </td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let d">
                @if (!d.isSettled) {
                  <button mat-stroked-button (click)="settle(d)" [disabled]="busy()">Saldar</button>
                }
              </td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="columns"></tr>
            <tr mat-row *matRowDef="let row; columns: columns"></tr>
          </table>
        }
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 16px; }
    .top { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
    form { display: flex; gap: 12px; align-items: baseline; margin-top: 12px; }
    .score { font: var(--mat-sys-headline-medium); margin: 12px 0 4px; }
    .score span { font: var(--mat-sys-title-medium); color: var(--mat-sys-on-surface-variant); }
    .muted { color: var(--mat-sys-on-surface-variant); margin: 4px 0; }
    table { width: 100%; }
  `,
})
export class Debts implements OnInit {
  private readonly api = inject(DebtsService);
  private readonly snack = inject(MatSnackBar);
  private readonly notifications = inject(NotificationsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly columns = ['createdAt', 'amount', 'negotiatedAmount', 'status', 'actions'];
  readonly debts = signal<Debt[]>([]);
  readonly score = signal<CreditScore | null>(null);
  readonly busy = signal(false);

  readonly form = inject(FormBuilder).group({
    amount: [null as number | null, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void {
    this.load();
    this.notifications.changed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
  }

  async load(): Promise<void> {
    const [debts, score] = await Promise.allSettled([
      firstValueFrom(this.api.getMine()),
      firstValueFrom(this.api.getMyScore()),
    ]);
    if (debts.status === 'fulfilled') this.debts.set(debts.value);
    else this.toast(errorMessage(debts.reason, 'No se pudieron cargar las deudas.'));
    this.score.set(score.status === 'fulfilled' ? score.value : null);
  }

  async create(): Promise<void> {
    const amount = this.form.value.amount;
    if (!amount) return;
    await this.run(() => firstValueFrom(this.api.create(amount)), 'Deuda registrada.');
    this.form.reset();
  }

  async settle(debt: Debt): Promise<void> {
    await this.run(() => firstValueFrom(this.api.settle(debt.id)), 'Deuda saldada.');
  }

  private async run(action: () => Promise<unknown>, ok: string): Promise<void> {
    this.busy.set(true);
    try {
      await action();
      this.toast(ok);
      await this.load();
    } catch (err) {
      this.toast(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }

  private toast(message: string): void {
    this.snack.open(message, 'Cerrar', { duration: 4000 });
  }
}
