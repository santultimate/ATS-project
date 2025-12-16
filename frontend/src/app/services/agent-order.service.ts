import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface OrderPayload {
  userId: number;
  symbol: string;
  side: 'BUY' | 'SELL';
  type: 'MARKET' | 'LIMIT';
  quantity: number;
  price?: number;
  dryRun?: boolean;
}

export interface Delegation {
  id: number;
  user_id: number;
  agent_id: number;
  scope: string;
  max_order_amount: number;
  daily_limit: number;
  instruments_allowed: string[];
  auto_execute: boolean;
  require_approval_threshold: number;
  approved_by_user: boolean;
  active: boolean;
  valid_from: string;
  valid_to?: string;
  agent_name?: string;
}

export interface OrderAudit {
  id: number;
  user_id: number;
  agent_id: number;
  request_id: string;
  order_payload: any;
  estimated_cost: number;
  result_payload?: any;
  status: string;
  reason?: string;
  requires_approval: boolean;
  approved_by_user: boolean;
  created_at: string;
  executed_at?: string;
  agent_name?: string;
}

export interface AIProposal {
  action: 'BUY' | 'SELL' | 'HOLD';
  symbol: string;
  reason: string;
  confidence: number;
  currentPrice: number;
  shortMA: number;
  longMA: number;
  rsi?: number;
  suggestedQty?: string;
  suggestedAmount?: number;
  availableBalance?: number;
  timeframe: string;
  timestamp: string;
}

@Injectable({
  providedIn: 'root'
})
export class AgentOrderService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  private getHeaders(agentKey: string): HttpHeaders {
    return new HttpHeaders().set('x-agent-key', agentKey);
  }

  placeOrder(agentKey: string, agentId: number, payload: OrderPayload): Observable<any> {
    const headers = this.getHeaders(agentKey);
    return this.http.post(`${this.apiUrl}/agents/${agentId}/trade`, payload, { headers });
  }

  getDelegation(userId: number, agentKey: string): Observable<any> {
    const headers = this.getHeaders(agentKey);
    return this.http.get(`${this.apiUrl}/delegations?userId=${userId}`, { headers });
  }

  getAuditLogs(userId: number, agentKey: string, limit = 100, offset = 0, status?: string): Observable<any> {
    const headers = this.getHeaders(agentKey);
    let url = `${this.apiUrl}/audit?userId=${userId}&limit=${limit}&offset=${offset}`;
    if (status) {
      url += `&status=${status}`;
    }
    return this.http.get(url, { headers });
  }

  getPendingApprovals(userId: number, agentKey: string): Observable<any> {
    const headers = this.getHeaders(agentKey);
    return this.http.get(`${this.apiUrl}/audit/pending-approvals?userId=${userId}`, { headers });
  }

  approveOrder(auditId: number, userId: number, approved: boolean, agentKey: string): Observable<any> {
    const headers = this.getHeaders(agentKey);
    return this.http.post(`${this.apiUrl}/audit/${auditId}/approve`, {
      approved,
      userId
    }, { headers });
  }

  getAIProposal(userId: number, agentId: number, symbol: string, options: any = {}, agentKey: string): Observable<any> {
    const headers = this.getHeaders(agentKey);
    return this.http.post(`${this.apiUrl}/ai/propose`, {
      userId,
      agentId,
      symbol,
      options
    }, { headers });
  }

  getAIProposalsMultiple(userId: number, agentId: number, symbols: string[], options: any = {}, agentKey: string): Observable<any> {
    const headers = this.getHeaders(agentKey);
    return this.http.post(`${this.apiUrl}/ai/propose-multiple`, {
      userId,
      agentId,
      symbols,
      options
    }, { headers });
  }
}

