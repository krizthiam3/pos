import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface CashRegister {
  id: number;
  user_id: number;
  user_name?: string;
  opening_amount: number;
  closing_amount: number;
  status: string;
  opened_at: string;
  closed_at: string;
}

export interface CashMovement {
  id: number;
  cash_register_id: number;
  type: string;
  amount: number;
  description: string;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class CashRegisterService {
  private apiUrl = 'https://api-pos-webapp.azurewebsites.net/api/cash-register';

  constructor(private http: HttpClient) {}

  getStatus(): Observable<CashRegister> {
    return this.http.get<any>(`${this.apiUrl}/status`).pipe(map(res => res.data));
  }

  open(amount: number): Observable<CashRegister> {
    return this.http.post<any>(`${this.apiUrl}/open`, { opening_amount: amount }).pipe(map(res => res.data));
  }

  close(amount: number): Observable<CashRegister> {
    return this.http.post<any>(`${this.apiUrl}/close`, { closing_amount: amount }).pipe(map(res => res.data));
  }

  addMovement(movement: { type: string; amount: number; description: string }): Observable<CashMovement> {
    return this.http.post<any>(`${this.apiUrl}/movement`, movement).pipe(map(res => res.data));
  }

  getMovements(): Observable<CashMovement[]> {
    return this.http.get<any>(`${this.apiUrl}/status`).pipe(map(res => res.data?.movements || []));
  }
}
