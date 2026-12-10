export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface CurrentUser {
  userId: string;
  name: string;
  roles: string[];
}

export interface Debt {
  id: string;
  amount: number;
  userId: string;
  isSettled: boolean;
  negotiatedAmount: number | null;
  createdAt: string;
}

export interface CreditScore {
  userId: string;
  score: number;
  rating: string;
  settledDebts: number;
  activeDebts: number;
  updatedAt: string;
  hasHistory: boolean;
}

/** Convierte el cuerpo de error del backend (string, lista o ProblemDetails) en un texto legible. */
export function errorMessage(err: unknown, fallback = 'Ocurrió un error inesperado.'): string {
  const body = (err as { error?: unknown })?.error;
  if (typeof body === 'string' && body.trim()) return body;
  if (Array.isArray(body) && body.length) return body.join(' ');
  const title = (body as { title?: string })?.title;
  return title ?? fallback;
}