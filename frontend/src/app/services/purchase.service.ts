import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Purchase, CreatePurchaseRequest } from '../models/purchase.model';

@Injectable({ providedIn: 'root' })
export class PurchaseService {
  private apiUrl = 'https://api-pos-webapp.azurewebsites.net/api/purchases';

  constructor(private http: HttpClient) {}

  getAll(supplierId?: number, dateFrom?: string, dateTo?: string): Observable<Purchase[]> {
    let params = new HttpParams();
    if (supplierId) params = params.set('supplier_id', supplierId.toString());
    if (dateFrom) params = params.set('date_from', dateFrom);
    if (dateTo) params = params.set('date_to', dateTo);
    return this.http.get<any>(this.apiUrl, { params }).pipe(map(res => res.data));
  }

  getById(id: number): Observable<Purchase> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(map(res => res.data));
  }

  create(purchase: CreatePurchaseRequest): Observable<Purchase> {
    return this.http.post<any>(this.apiUrl, { ...purchase, details: purchase.items }).pipe(map(res => res.data));
  }
}
