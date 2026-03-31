import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface ProductData {
  product_name: string;
  image_url: string;
  brands: string;
  nutriscore_grade: string;
  categories: string;
  _id: string; // barcode
}

@Injectable({
  providedIn: 'root'
})
export class OpenFoodFactsService {
  private apiUrl = environment.openFoodFactsUrl;

  constructor(private http: HttpClient) { }

  getProduct(barcode: string): Observable<ProductData | null> {
    return this.http.get<any>(`${this.apiUrl}/${barcode}`).pipe(
      map(response => {
        if ((response.status === 1 || response.status === '1') && response.product) {
          return {
            product_name: response.product.product_name || 'Producto desconocido',
            image_url: response.product.image_url || '',
            brands: response.product.brands || '',
            nutriscore_grade: response.product.nutriscore_grade || '',
            categories: response.product.categories || '',
            _id: response.product._id || barcode
          };
        }
        return null;
      }),
      catchError(error => {
        console.error('OpenFoodFacts API Error:', error);
        // Si el producto no se encuentra (404), devolvemos null en lugar de fallar
        if (error.status === 404) {
          return of(null);
        }
        throw error;
      })
    );
  }
}
