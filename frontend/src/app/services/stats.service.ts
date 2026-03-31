import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ConsumptionLog {
  productId?: string;
  productName: string;
  quantity: number;
  status: 'consumed' | 'wasted';
  date?: Date;
}

export interface DashboardStats {
  savedCountMonth: number;
  utilizationPercentage: number;
  savedCountWeek: number;
  weeklyHistory: { label: string; saved: number; wasted: number }[];
}

@Injectable({
  providedIn: 'root'
})
export class StatsService {
  private apiUrl = `${environment.apiUrl}/stats`;

  constructor(private http: HttpClient) { }

  logConsumption(log: ConsumptionLog): Observable<any> {
    return this.http.post(`${this.apiUrl}/log`, log);
  }

  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.apiUrl}/dashboard`);
  }
}
