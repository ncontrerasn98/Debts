import { HttpClient, HttpContext, HttpContextToken } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthTokens, CurrentUser } from './models';

/** Marca requests que no deben llevar el access token ni reintentar con refresh. */
export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);

const REFRESH_KEY = 'debts.refreshToken';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  // El access token vive solo en memoria; el refresh token se guarda para sobrevivir a un F5.
  readonly accessToken = signal<string | null>(null);
  readonly user = signal<CurrentUser | null>(null);
  readonly isLoggedIn = computed(() => this.accessToken() !== null);

  private refreshing: Promise<string | null> | null = null;

  async login(name: string, password: string): Promise<void> {
    const tokens = await firstValueFrom(
      this.http.post<AuthTokens>('/api/auth/login', { name, password }, { context: skipAuth() }),
    );
    await this.startSession(tokens);
  }

  async register(name: string, password: string): Promise<void> {
    await firstValueFrom(this.http.post('/api/users', { name, password }, { context: skipAuth() }));
    await this.login(name, password);
  }

  /** Pide un access token nuevo con el refresh token. Comparte la misma promesa si ya hay uno en curso. */
  refreshAccessToken(): Promise<string | null> {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (!refreshToken) return Promise.resolve(null);

    this.refreshing ??= firstValueFrom(
      this.http.post<AuthTokens>('/api/auth/refresh', { refreshToken }, { context: skipAuth() }),
    )
      .then(async (tokens) => {
        await this.startSession(tokens);
        return tokens.accessToken;
      })
      .catch(() => {
        this.clearSession();
        return null;
      })
      .finally(() => (this.refreshing = null));

    return this.refreshing;
  }

  /** Al abrir la app, intenta recuperar la sesión con el refresh token guardado. */
  async restoreSession(): Promise<void> {
    await this.refreshAccessToken();
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post('/api/auth/logout', {}));
    } catch {
      // Si el backend falla igual cerramos la sesión local.
    }
    this.clearSession();
    await this.router.navigate(['/login']);
  }

  clearSession(): void {
    this.accessToken.set(null);
    this.user.set(null);
    localStorage.removeItem(REFRESH_KEY);
  }

  private async startSession(tokens: AuthTokens): Promise<void> {
    this.accessToken.set(tokens.accessToken);
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    this.user.set(await firstValueFrom(this.http.get<CurrentUser>('/api/auth/me')));
  }
}

function skipAuth(): HttpContext {
  return new HttpContext().set(SKIP_AUTH, true);
}