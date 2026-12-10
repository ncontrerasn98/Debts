import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { CreditScore, Debt } from './models';

// Los endpoints de escritura son idempotentes: cada operación lleva su propia clave.
const idempotent = () => ({ headers: new HttpHeaders({ 'Idempotency-Key': crypto.randomUUID() }) });

@Injectable({ providedIn: 'root' })
export class DebtsService {
  private readonly http = inject(HttpClient);

  getMine() {
    return this.http.get<Debt[]>('/api/debts');
  }

  create(amount: number) {
    return this.http.post<string>('/api/debts', { amount }, idempotent());
  }

  settle(id: string) {
    return this.http.patch<void>(`/api/debts/${id}/settle`, {}, idempotent());
  }

  getMyScore() {
    return this.http.get<CreditScore>('/api/users/me/credit-score');
  }
}