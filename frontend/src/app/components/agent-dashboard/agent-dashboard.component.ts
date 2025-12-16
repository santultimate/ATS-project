import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AgentOrderService, Delegation, OrderAudit, AIProposal } from '../../services/agent-order.service';
import { BalanceService, Balance } from '../../services/balance.service';
import { NotificationService, Notification } from '../../services/notification.service';

@Component({
  selector: 'app-agent-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './agent-dashboard.component.html',
  styleUrls: ['./agent-dashboard.component.css']
})
export class AgentDashboardComponent implements OnInit, OnDestroy {
  // Configuration
  userId: number = 1; // Should come from auth service
  agentId: number = 1; // Should come from route or config
  agentKey: string = ''; // Should be stored securely
  
  // Data
  delegation: Delegation | null = null;
  balances: Balance[] = [];
  auditLogs: OrderAudit[] = [];
  pendingApprovals: OrderAudit[] = [];
  notifications: Notification[] = [];
  unreadCount: number = 0;
  
  // AI Proposal
  aiProposal: AIProposal | null = null;
  proposalSymbol: string = 'BTCUSDT';
  loadingProposal: boolean = false;
  
  // Order form
  orderForm = {
    symbol: 'BTCUSDT',
    side: 'BUY' as 'BUY' | 'SELL',
    type: 'MARKET' as 'MARKET' | 'LIMIT',
    quantity: 0.001,
    price: 0,
    dryRun: true // Default to dry-run for safety
  };
  
  loading: boolean = false;
  error: string = '';
  success: string = '';
  
  // Filters for audit logs
  auditFilters = {
    status: '',
    symbol: '',
    search: ''
  };
  
  // Auto-refresh settings
  autoRefreshEnabled: boolean = false;
  autoRefreshInterval: number = 30000; // 30 seconds
  private refreshTimer: any = null;

  constructor(
    private agentOrderService: AgentOrderService,
    private balanceService: BalanceService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }
  
  ngOnDestroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
    }
  }
  
  toggleAutoRefresh(): void {
    this.autoRefreshEnabled = !this.autoRefreshEnabled;
    if (this.autoRefreshEnabled) {
      this.refreshTimer = setInterval(() => {
        this.loadBalances();
        this.loadNotifications();
        this.loadPendingApprovals();
      }, this.autoRefreshInterval);
    } else {
      if (this.refreshTimer) {
        clearInterval(this.refreshTimer);
        this.refreshTimer = null;
      }
    }
  }

  loadData(): void {
    if (!this.agentKey) {
      this.error = 'Agent API key is required';
      return;
    }

    this.loadDelegation();
    this.loadBalances();
    this.loadAuditLogs();
    this.loadPendingApprovals();
    this.loadNotifications();
  }

  loadDelegation(): void {
    this.agentOrderService.getDelegation(this.userId, this.agentKey).subscribe({
      next: (response) => {
        if (response.success && response.data.length > 0) {
          this.delegation = response.data.find((d: Delegation) => d.agent_id === this.agentId) || null;
        }
      },
      error: (err) => {
        console.error('Error loading delegation:', err);
        this.error = 'Failed to load delegation';
      }
    });
  }

  loadBalances(): void {
    this.balanceService.getBalances().subscribe({
      next: (response) => {
        if (response.success) {
          this.balances = response.data.balances || [];
        }
      },
      error: (err) => {
        console.error('Error loading balances:', err);
        // Don't show error if it's just missing Binance config
        if (err.error?.message?.includes('Binance API keys')) {
          // Silently handle - user needs to configure Binance
          this.balances = [];
        } else {
          this.error = err.error?.message || 'Failed to load balances';
        }
      }
    });
  }

  loadAuditLogs(): void {
    this.agentOrderService.getAuditLogs(this.userId, this.agentKey, 50).subscribe({
      next: (response) => {
        if (response.success) {
          this.auditLogs = response.data;
        }
      },
      error: (err) => {
        console.error('Error loading audit logs:', err);
      }
    });
  }

  loadPendingApprovals(): void {
    this.agentOrderService.getPendingApprovals(this.userId, this.agentKey).subscribe({
      next: (response) => {
        if (response.success) {
          this.pendingApprovals = response.data;
        }
      },
      error: (err) => {
        console.error('Error loading pending approvals:', err);
      }
    });
  }

  loadNotifications(): void {
    this.notificationService.getNotifications(this.userId, 20).subscribe({
      next: (response) => {
        if (response.success) {
          this.notifications = response.data;
          this.unreadCount = response.unread_count;
        }
      },
      error: (err) => {
        console.error('Error loading notifications:', err);
      }
    });
  }

  requestAIProposal(): void {
    if (!this.proposalSymbol) {
      this.error = 'Please enter a symbol';
      return;
    }

    this.loadingProposal = true;
    this.aiProposal = null;
    this.error = '';

    this.agentOrderService.getAIProposal(
      this.userId,
      this.agentId,
      this.proposalSymbol.toUpperCase(),
      {},
      this.agentKey
    ).subscribe({
      next: (response) => {
        this.loadingProposal = false;
        if (response.success && response.data) {
          this.aiProposal = response.data;
          const proposal = this.aiProposal;
          if (proposal && proposal.action !== 'HOLD' && proposal.suggestedQty) {
            this.orderForm.quantity = parseFloat(proposal.suggestedQty);
            this.orderForm.symbol = proposal.symbol;
            this.orderForm.side = proposal.action;
          }
        }
      },
      error: (err) => {
        this.loadingProposal = false;
        this.error = err.error?.message || 'Failed to get AI proposal';
      }
    });
  }

  executeOrder(): void {
    if (!this.orderForm.symbol || !this.orderForm.quantity) {
      this.error = 'Please fill in all required fields';
      return;
    }

    if (this.orderForm.type === 'LIMIT' && !this.orderForm.price) {
      this.error = 'Price is required for LIMIT orders';
      return;
    }

    if (!this.orderForm.dryRun && !confirm(`Are you sure you want to place a REAL order? This will execute on Binance.`)) {
      return;
    }

    this.loading = true;
    this.error = '';
    this.success = '';

    const payload: any = {
      userId: this.userId,
      symbol: this.orderForm.symbol.toUpperCase(),
      side: this.orderForm.side,
      type: this.orderForm.type,
      quantity: this.orderForm.quantity,
      dryRun: this.orderForm.dryRun
    };
    
    if (this.orderForm.type === 'LIMIT' && this.orderForm.price) {
      payload.price = this.orderForm.price;
    }

    this.agentOrderService.placeOrder(this.agentKey, this.agentId, payload).subscribe({
      next: (response) => {
        this.loading = false;
        if (response.success) {
          if (this.orderForm.dryRun) {
            this.success = 'Dry-run completed successfully. Order would have been placed.';
          } else {
            this.success = response.message || 'Order placed successfully';
          }
          if (response.data?.requires_approval) {
            this.success = 'Order requires approval';
          }
          this.loadData();
        } else {
          this.error = response.message || 'Failed to place order';
        }
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.message || 'Failed to place order';
      }
    });
  }
  
  getFilteredAuditLogs(): OrderAudit[] {
    let filtered = [...this.auditLogs];
    
    if (this.auditFilters.status) {
      filtered = filtered.filter(log => log.status === this.auditFilters.status);
    }
    
    if (this.auditFilters.symbol) {
      filtered = filtered.filter(log => 
        log.order_payload?.symbol?.toUpperCase().includes(this.auditFilters.symbol.toUpperCase())
      );
    }
    
    if (this.auditFilters.search) {
      const searchLower = this.auditFilters.search.toLowerCase();
      filtered = filtered.filter(log => 
        log.request_id.toLowerCase().includes(searchLower) ||
        log.order_payload?.symbol?.toLowerCase().includes(searchLower) ||
        log.status.toLowerCase().includes(searchLower)
      );
    }
    
    return filtered;
  }
  
  clearFilters(): void {
    this.auditFilters = {
      status: '',
      symbol: '',
      search: ''
    };
  }

  approveOrder(auditId: number, approved: boolean): void {
    this.agentOrderService.approveOrder(auditId, this.userId, approved, this.agentKey).subscribe({
      next: (response) => {
        if (response.success) {
          this.success = approved ? 'Order approved' : 'Order rejected';
          this.loadPendingApprovals();
          this.loadAuditLogs();
        }
      },
      error: (err) => {
        this.error = err.error?.message || 'Failed to approve order';
      }
    });
  }

  markNotificationAsRead(notificationId: number): void {
    this.notificationService.markAsRead(notificationId, this.userId).subscribe({
      next: () => {
        this.loadNotifications();
      },
      error: (err) => {
        console.error('Error marking notification as read:', err);
      }
    });
  }

  getStatusClass(status: string): string {
    const statusMap: { [key: string]: string } = {
      'placed': 'success',
      'pending': 'warning',
      'pending_approval': 'info',
      'rejected': 'danger',
      'failed': 'danger',
      'approved': 'success'
    };
    return statusMap[status] || 'secondary';
  }
  
  parseFloat(value: string | number): number {
    return parseFloat(String(value));
  }
}

