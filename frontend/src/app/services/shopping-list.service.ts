import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ShoppingItem {
  _id?: string;
  userId?: string;
  name: string;
  amount: number;
  unit: string;
  isChecked: boolean;
  category: string;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ShoppingListService {
  private apiUrl = `${environment.apiUrl}/shopping-list`;

  constructor(private http: HttpClient) { }

  getItems(): Observable<ShoppingItem[]> {
    return this.http.get<ShoppingItem[]>(this.apiUrl);
  }

  addItem(item: ShoppingItem): Observable<ShoppingItem> {
    return this.http.post<ShoppingItem>(this.apiUrl, item);
  }

  updateItem(id: string, updates: Partial<ShoppingItem>): Observable<ShoppingItem> {
    return this.http.put<ShoppingItem>(`${this.apiUrl}/${id}`, updates);
  }

  deleteItem(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  deleteCompleted(): Observable<any> {
    return this.http.delete(`${this.apiUrl}/completed`);
  }
}
