import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/models';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule],
  template: `
    <mat-card class="login-card" appearance="outlined">
      <mat-card-header>
        <mat-card-title>{{ registering() ? 'Crear cuenta' : 'Ingresar a Debts' }}</mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline">
            <mat-label>Usuario</mat-label>
            <input matInput formControlName="name" autocomplete="username" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Contraseña</mat-label>
            <input matInput type="password" formControlName="password"
                   [autocomplete]="registering() ? 'new-password' : 'current-password'" />
          </mat-form-field>
          @if (error()) {
            <p class="error">{{ error() }}</p>
          }
          <button mat-flat-button type="submit" [disabled]="form.invalid || busy()">
            {{ registering() ? 'Crear cuenta' : 'Ingresar' }}
          </button>
          <button mat-button type="button" (click)="registering.set(!registering())">
            {{ registering() ? 'Ya tengo cuenta' : 'Crear una cuenta' }}
          </button>
        </form>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    :host { display: grid; place-items: center; min-height: 100vh; padding: 16px; box-sizing: border-box; }
    .login-card { width: 100%; max-width: 380px; }
    form { display: flex; flex-direction: column; gap: 4px; margin-top: 16px; }
    .error { color: var(--mat-sys-error); margin: 0 0 8px; }
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly registering = signal(false);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    password: ['', Validators.required],
  });

  async submit(): Promise<void> {
    const { name, password } = this.form.getRawValue();
    this.busy.set(true);
    this.error.set(null);
    try {
      if (this.registering()) await this.auth.register(name, password);
      else await this.auth.login(name, password);
      await this.router.navigate(['/']);
    } catch (err) {
      this.error.set(errorMessage(err, 'No se pudo ingresar.'));
    } finally {
      this.busy.set(false);
    }
  }
}
