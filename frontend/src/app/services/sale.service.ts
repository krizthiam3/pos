import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Sale, CreateSaleRequest } from '../models/sale.model';

@Injectable({ providedIn: 'root' })
export class SaleService {
  private apiUrl = 'https://api-pos-webapp.azurewebsites.net/api/sales';

  constructor(private http: HttpClient) {}

  getAll(dateFrom?: string, dateTo?: string): Observable<Sale[]> {
    let params = new HttpParams();
    if (dateFrom) params = params.set('date_from', dateFrom);
    if (dateTo) params = params.set('date_to', dateTo);
    return this.http.get<any>(this.apiUrl, { params }).pipe(map(res => res.data));
  }

  getById(id: number): Observable<Sale> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(map(res => res.data));
  }

  create(sale: CreateSaleRequest): Observable<Sale> {
    return this.http.post<any>(this.apiUrl, { ...sale, details: sale.items }).pipe(map(res => res.data));
  }

  cancel(id: number): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}/cancel`, {}).pipe(map(res => res.data));
  }
}
