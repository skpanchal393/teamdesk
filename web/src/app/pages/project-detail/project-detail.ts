import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Project, STATUS_LABELS, Task, TaskPriority, TaskStatus } from '../../core/models';

@Component({
  selector: 'app-project-detail',
  imports: [RouterLink, ReactiveFormsModule, FormsModule, DatePipe],
  template: `
    <a routerLink="/projects" class="muted back">← All projects</a>
    @if (project(); as p) {
      <h1>{{ p.name }}</h1>
      <p class="muted">{{ p.description }}</p>

      @if (canManage()) {
        <form class="card new row" [formGroup]="taskForm" (ngSubmit)="addTask()">
          <div class="grow"><label for="title">New task</label><input id="title" formControlName="title" /></div>
          <div>
            <label for="assignee">Assignee</label>
            <select id="assignee" formControlName="assignee">
              <option value="">Unassigned</option>
              @for (m of p.members; track m._id) {
                <option [value]="m._id">{{ m.name }}</option>
              }
            </select>
          </div>
          <div>
            <label for="priority">Priority</label>
            <select id="priority" formControlName="priority">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div><label for="due">Due</label><input id="due" type="date" formControlName="dueDate" /></div>
          <button class="btn" type="submit" [disabled]="taskForm.invalid">Add</button>
        </form>
      }

      <div class="board">
        @for (status of statuses; track status) {
          <section class="column">
            <h2>{{ labels[status] }} <span class="muted">({{ byStatus()[status].length }})</span></h2>
            @for (t of byStatus()[status]; track t._id) {
              <article class="card task">
                <strong>{{ t.title }}</strong>
                <div class="meta">
                  <span class="badge priority-{{ t.priority }}">{{ t.priority }}</span>
                  <span class="muted">{{ t.assignee?.name ?? 'Unassigned' }}</span>
                  @if (t.dueDate) {
                    <span class="muted">· due {{ t.dueDate | date: 'd MMM' }}</span>
                  }
                </div>
                @if (canMove(t)) {
                  <select [ngModel]="t.status" (ngModelChange)="move(t, $event)" aria-label="Change status">
                    @for (s of statuses; track s) {
                      <option [value]="s">{{ labels[s] }}</option>
                    }
                  </select>
                }
              </article>
            }
          </section>
        }
      </div>
    }
  `,
  styles: `
    .back { text-decoration: none; display: inline-block; margin-bottom: 12px; }
    .new { margin-bottom: 16px; }
    .grow { flex: 1; min-width: 200px; }
    .board { display: grid; grid-template-columns: repeat(4, minmax(220px, 1fr)); gap: 12px; overflow-x: auto; }
    .column { background: #eceff5; border-radius: 10px; padding: 10px; min-height: 200px; }
    .task { margin-bottom: 8px; display: flex; flex-direction: column; gap: 8px; }
    .meta { display: flex; gap: 6px; align-items: center; font-size: 12px; flex-wrap: wrap; }
  `,
})
export class ProjectDetailPage {
  readonly id = input.required<string>();

  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  protected readonly project = signal<Project | null>(null);
  protected readonly tasks = signal<Task[]>([]);
  protected readonly statuses = Object.keys(STATUS_LABELS) as TaskStatus[];
  protected readonly labels = STATUS_LABELS;

  protected readonly byStatus = computed(() => {
    const groups = { todo: [], in_progress: [], review: [], done: [] } as Record<TaskStatus, Task[]>;
    this.tasks().forEach((t) => groups[t.status].push(t));
    return groups;
  });

  protected readonly canManage = computed(() => {
    const user = this.auth.user();
    const p = this.project();
    return !!user && !!p && (user.role === 'admin' || (user.role === 'manager' && p.manager._id === user.sub));
  });

  protected readonly taskForm = inject(NonNullableFormBuilder).group({
    title: ['', [Validators.required, Validators.minLength(2)]],
    assignee: [''],
    priority: ['medium' as TaskPriority],
    dueDate: [''],
  });

  constructor() {
    effect(() => this.load(this.id()));
  }

  load(id: string) {
    this.api.project(id).subscribe((p) => this.project.set(p));
    this.api.tasks({ project: id }).subscribe((t) => this.tasks.set(t));
  }

  canMove(task: Task) {
    return this.canManage() || (this.auth.hasRole('agent') && task.assignee?._id === this.auth.user()?.sub);
  }

  move(task: Task, status: TaskStatus) {
    this.api.updateTask(task._id, { status }).subscribe(() => {
      this.tasks.update((list) => list.map((t) => (t._id === task._id ? { ...t, status } : t)));
    });
  }

  addTask() {
    const { title, assignee, priority, dueDate } = this.taskForm.getRawValue();
    this.api
      .createTask({
        title,
        project: this.id(),
        priority,
        ...(assignee ? { assignee } : {}),
        ...(dueDate ? { dueDate } : {}),
      })
      .subscribe(() => {
        this.taskForm.reset({ title: '', assignee: '', priority: 'medium', dueDate: '' });
        this.load(this.id());
      });
  }
}
