import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Project } from '../../core/models';

@Component({
  selector: 'app-projects',
  imports: [RouterLink, ReactiveFormsModule],
  template: `
    <div class="head">
      <h1>Projects</h1>
      @if (canCreate) {
        <button class="btn" (click)="showForm.set(!showForm())">{{ showForm() ? 'Cancel' : 'New project' }}</button>
      }
    </div>

    @if (showForm()) {
      <form class="card new" [formGroup]="form" (ngSubmit)="create()">
        <div class="field"><label for="name">Name</label><input id="name" formControlName="name" /></div>
        <div class="field">
          <label for="description">Description</label>
          <textarea id="description" rows="2" formControlName="description"></textarea>
        </div>
        <button class="btn" type="submit" [disabled]="form.invalid">Create</button>
      </form>
    }

    <div class="grid">
      @for (p of projects(); track p._id) {
        <a class="card project" [routerLink]="['/projects', p._id]">
          <div class="row-between">
            <strong>{{ p.name }}</strong>
            <span class="badge">{{ p.status.replace('_', ' ') }}</span>
          </div>
          <p class="muted">{{ p.description || 'No description' }}</p>
          <span class="muted small">Manager: {{ p.manager.name }} · {{ p.members.length }} members</span>
        </a>
      } @empty {
        <p class="muted">No projects yet.</p>
      }
    </div>
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .head h1 { margin: 0; }
    .new { margin-bottom: 16px; max-width: 520px; }
    .project { text-decoration: none; color: inherit; transition: box-shadow 0.15s; }
    .project:hover { box-shadow: 0 4px 14px rgba(29, 36, 51, 0.08); }
    .row-between { display: flex; justify-content: space-between; gap: 8px; }
    .small { font-size: 12px; }
  `,
})
export class ProjectsPage {
  private readonly api = inject(ApiService);
  protected readonly canCreate = inject(AuthService).hasRole('admin', 'manager');
  protected readonly projects = signal<Project[]>([]);
  protected readonly showForm = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
  });

  constructor() {
    this.load();
  }

  load() {
    this.api.projects().subscribe((p) => this.projects.set(p));
  }

  create() {
    this.api.createProject(this.form.getRawValue()).subscribe(() => {
      this.form.reset();
      this.showForm.set(false);
      this.load();
    });
  }
}
