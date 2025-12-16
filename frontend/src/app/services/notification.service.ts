import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Notification {
  id: number;
  user_id: number;
  type: string;
  title: string;
  message: string;
  metadata: any;
  read: boolean;
  created_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  getNotifications(userId: number, limit = 50, offset = 0, unreadOnly = false): Observable<any> {
    return this.http.get(`${this.apiUrl}/notifications?userId=${userId}&limit=${limit}&offset=${offset}&unreadOnly=${unreadOnly}`);
  }

  markAsRead(notificationId: number, userId: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/notifications/${notificationId}/read?userId=${userId}`, {});
  }

  markAllAsRead(userId: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/notifications/read-all?userId=${userId}`, {});
  }

  deleteNotification(notificationId: number, userId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/notifications/${notificationId}?userId=${userId}`);
  }
}

