import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Product } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private apiUrl = 'https://api-pos-webapp.azurewebsites.net/api/products';

  constructor(private http: HttpClient) {}

  getAll(search?: string, categoryId?: number): Observable<Product[]> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    if (categoryId) params = params.set('category_id', categoryId.toString());
    return this.http.get<any>(this.apiUrl, { params }).pipe(map(res => res.data));
  }

  getActive(search?: string, categoryId?: number): Observable<Product[]> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    if (categoryId) params = params.set('category_id', categoryId.toString());
    return this.http.get<any>(`${this.apiUrl}/active`, { params }).pipe(map(res => res.data));
  }

  toggleStatus(id: number, status: number): Observable<Product> {
    return this.http.put<any>(`${this.apiUrl}/${id}/status`, { status }).pipe(map(res => res.data));
  }

  getById(id: number): Observable<Product> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(map(res => res.data));
  }

  create(product: Partial<Product>): Observable<Product> {
    return this.http.post<any>(this.apiUrl, product).pipe(map(res => res.data));
  }

  update(id: number, product: Partial<Product>): Observable<Product> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, product).pipe(map(res => res.data));
  }

  delete(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`).pipe(map(res => res.data));
  }

  search(query: string): Observable<Product[]> {
    const params = new HttpParams().set('search', query);
    return this.http.get<any>(this.apiUrl, { params }).pipe(map(res => res.data));
  }
}
