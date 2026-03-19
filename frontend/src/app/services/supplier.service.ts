import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Supplier } from '../models/supplier.model';

@Injectable({ providedIn: 'root' })
export class SupplierService {
  private apiUrl = 'https://api-pos-webapp.azurewebsites.net/api/suppliers';

  constructor(private http: HttpClient) {}

  getAll(): Observable<Supplier[]> {
    return this.http.get<any>(this.apiUrl).pipe(map(res => res.data));
  }

  getActive(): Observable<Supplier[]> {
    return this.http.get<any>(`${this.apiUrl}/active`).pipe(map(res => res.data));
  }

  getById(id: number): Observable<Supplier> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(map(res => res.data));
  }

  create(supplier: Partial<Supplier>): Observable<Supplier> {
    return this.http.post<any>(this.apiUrl, supplier).pipe(map(res => res.data));
  }

  update(id: number, supplier: Partial<Supplier>): Observable<Supplier> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, supplier).pipe(map(res => res.data));
  }
}
