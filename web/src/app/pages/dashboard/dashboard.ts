import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { STATUS_LABELS, TaskStatus } from '../../core/models';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  template: `
    <h1>Hello, {{ auth.user()?.name }}</h1>
    @if (summary(); as s) {
      <div class="grid">
        <div class="card stat"><span class="num">{{ s.projects }}</span><span class="muted">Projects</span></div>
        <div class="card stat"><span class="num">{{ s.myOpenTasks }}</span><span class="muted">My open tasks</span></div>
        <div class="card stat"><span class="num warn">{{ s.overdue }}</span><span class="muted">Overdue</span></div>
        <div class="card stat"><span class="num">{{ total() }}</span><span class="muted">Total tasks</span></div>
      </div>
      <div class="card section">
        <h2>Tasks by status</h2>
        @for (status of statuses; track status) {
          <div class="bar-row">
            <span class="label">{{ labels[status] }}</span>
            <div class="bar"><div class="fill s-{{ status }}" [style.width.%]="percent(s.tasksByStatus[status])"></div></div>
            <span class="count">{{ s.tasksByStatus[status] }}</span>
          </div>
        }
      </div>
      <a class="btn" routerLink="/projects">Go to projects</a>
    } @else {
      <p class="muted">Loading…</p>
    }
  `,
  styles: `
    .stat { display: flex; flex-direction: column; gap: 4px; }
    .num { font-size: 28px; font-weight: 700; }
    .num.warn { color: var(--danger); }
    .section { margin: 16px 0; }
    .bar-row { display: grid; grid-template-columns: 110px 1fr 40px; gap: 12px; align-items: center; margin: 8px 0; }
    .bar { height: 10px; background: #eef0f4; border-radius: 5px; overflow: hidden; }
    .fill { height: 100%; background: var(--primary); }
    .fill.s-done { background: var(--success); }
    .fill.s-review { background: var(--warning); }
    .count { text-align: right; font-weight: 600; }
    .btn { display: inline-block; text-decoration: none; }
  `,
})
export class DashboardPage {
  protected readonly auth = inject(AuthService);
  protected readonly summary = toSignal(inject(ApiService).dashboard());
  protected readonly statuses = Object.keys(STATUS_LABELS) as TaskStatus[];
  protected readonly labels = STATUS_LABELS;

  protected readonly total = computed(() => {
    const s = this.summary();
    return s ? Object.values(s.tasksByStatus).reduce((a, b) => a + b, 0) : 0;
  });

  percent(n: number) {
    const t = this.total();
    return t ? Math.round((n / t) * 100) : 0;
  }
}
