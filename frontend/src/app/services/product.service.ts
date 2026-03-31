import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Product {
  _id?: string;
  name: string;
  barcode: string;
  expirationDate: string; // Enviamos como string ISO
  category?: string;
  imageUrl?: string;
  nutriscore?: string;
  brands?: string;
  quantity: number;
  unit?: 'ud' | 'g' | 'kg' | 'ml' | 'L';
}

export interface ProductAlerts {
  expired: Product[];
  upcoming: Product[];
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private apiUrl = `${environment.apiUrl}/products`;

  constructor(private http: HttpClient) {}

  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(this.apiUrl);
  }

  checkProductByBarcode(barcode: string): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.apiUrl}/check/${barcode}`);
  }

  addProduct(product: Product): Observable<any> {
    return this.http.post<any>(this.apiUrl, product);
  }

  updateProduct(product: Product): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${product._id}`, product);
  }

  deleteProduct(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  getAlerts(): Observable<ProductAlerts> {
    return this.http.get<ProductAlerts>(`${this.apiUrl}/alerts`);
  }
}
