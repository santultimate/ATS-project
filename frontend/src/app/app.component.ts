import { Component } from '@angular/core';
import { AgentDashboardComponent } from './components/agent-dashboard/agent-dashboard.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [AgentDashboardComponent],
  template: `
    <div class="app-container">
      <nav class="navbar navbar-dark bg-dark">
        <div class="container-fluid">
          <span class="navbar-brand mb-0 h1">Agent Trading System</span>
        </div>
      </nav>
      <main>
        <app-agent-dashboard></app-agent-dashboard>
      </main>
    </div>
  `,
  styles: [`
    .app-container {
      min-height: 100vh;
      background-color: #f5f5f5;
    }
    nav {
      margin-bottom: 0;
    }
    main {
      padding: 0;
    }
  `]
})
export class AppComponent {
  title = 'Agent Trading Dashboard';
}

