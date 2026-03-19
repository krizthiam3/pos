import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Customer } from '../models/customer.model';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private apiUrl = 'https://api-pos-webapp.azurewebsites.net/api/customers';

  constructor(private http: HttpClient) {}

  getAll(): Observable<Customer[]> {
    return this.http.get<any>(this.apiUrl).pipe(map(res => res.data));
  }

  getActive(): Observable<Customer[]> {
    return this.http.get<any>(`${this.apiUrl}/active`).pipe(map(res => res.data));
  }

  getById(id: number): Observable<Customer> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(map(res => res.data));
  }

  create(customer: Partial<Customer>): Observable<Customer> {
    return this.http.post<any>(this.apiUrl, customer).pipe(map(res => res.data));
  }

  update(id: number, customer: Partial<Customer>): Observable<Customer> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, customer).pipe(map(res => res.data));
  }

  getPurchaseHistory(id: number): Observable<any[]> {
    return this.http.get<any>(`${this.apiUrl}/${id}/purchases`).pipe(map(res => res.data));
  }
}
