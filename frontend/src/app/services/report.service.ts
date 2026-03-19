import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private apiUrl = 'https://api-pos-webapp.azurewebsites.net/api/reports';

  constructor(private http: HttpClient) {}

  salesByDay(startDate?: string, endDate?: string): Observable<any[]> {
    let params = new HttpParams();
    if (startDate) params = params.set('start_date', startDate);
    if (endDate) params = params.set('end_date', endDate);
    return this.http.get<any>(`${this.apiUrl}/sales`, { params }).pipe(map(res => res.data));
  }

  salesByProduct(startDate?: string, endDate?: string): Observable<any[]> {
    let params = new HttpParams();
    if (startDate) params = params.set('start_date', startDate);
    if (endDate) params = params.set('end_date', endDate);
    return this.http.get<any>(`${this.apiUrl}/products`, { params }).pipe(map(res => res.data));
  }

  topProducts(limit: number = 10): Observable<any[]> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<any>(`${this.apiUrl}/top-products`, { params }).pipe(map(res => res.data));
  }

  inventory(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/inventory`).pipe(map(res => res.data));
  }

  purchasesBySupplier(startDate?: string, endDate?: string): Observable<any[]> {
    let params = new HttpParams();
    if (startDate) params = params.set('start_date', startDate);
    if (endDate) params = params.set('end_date', endDate);
    return this.http.get<any>(`${this.apiUrl}/purchases`, { params }).pipe(map(res => res.data));
  }
}
