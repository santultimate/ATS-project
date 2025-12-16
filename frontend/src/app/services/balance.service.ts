import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Balance {
  asset: string;
  free: number;
  locked: number;
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class BalanceService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  getBalances(): Observable<any> {
    return this.http.get(`${this.apiUrl}/balance`);
  }

  getBalance(asset: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/balance/${asset}`);
  }
}

