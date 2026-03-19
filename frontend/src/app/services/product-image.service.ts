import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ProductImage } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductImageService {
  private apiUrl = 'https://api-pos-webapp.azurewebsites.net/api/product-images';

  constructor(private http: HttpClient) {}

  upload(productId: number, file: File, isPrimary: boolean = false): Observable<ProductImage> {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('product_id', productId.toString());
    formData.append('is_primary', isPrimary.toString());
    return this.http.post<ProductImage>(this.apiUrl, formData);
  }

  getByProduct(productId: number): Observable<ProductImage[]> {
    return this.http.get<ProductImage[]>(`${this.apiUrl}/product/${productId}`);
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
