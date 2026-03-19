import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Category } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private apiUrl = 'https://api-pos-webapp.azurewebsites.net/api/categories';

  constructor(private http: HttpClient) {}

  getAll(): Observable<Category[]> {
    return this.http.get<any>(this.apiUrl).pipe(map(res => res.data));
  }

  getActive(): Observable<Category[]> {
    return this.http.get<any>(`${this.apiUrl}/active`).pipe(map(res => res.data));
  }

  getById(id: number): Observable<Category> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(map(res => res.data));
  }

  create(category: Partial<Category>): Observable<Category> {
    return this.http.post<any>(this.apiUrl, category).pipe(map(res => res.data));
  }

  update(id: number, category: Partial<Category>): Observable<Category> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, category).pipe(map(res => res.data));
  }
}
