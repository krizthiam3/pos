import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface InventoryMovement {
  id: number;
  product_id: number;
  product_name?: string;
  type: string;
  quantity: number;
  reference_type: string;
  reference_id: number;
  notes: string;
  created_at?: string;
}

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private apiUrl = 'https://api-pos-webapp.azurewebsites.net/api/inventory';

  constructor(private http: HttpClient) {}

  getMovements(productId?: number, dateFrom?: string, dateTo?: string): Observable<InventoryMovement[]> {
    let params = new HttpParams();
    if (productId) {
      params = params.set('product_id', productId.toString());
    }
    if (dateFrom) {
      params = params.set('date_from', dateFrom);
    }
    if (dateTo) {
      params = params.set('date_to', dateTo);
    }
    return this.http.get<any>(this.apiUrl, { params }).pipe(map(res => res.data));
  }
}
