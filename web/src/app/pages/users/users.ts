import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { Role, UserSummary } from '../../core/models';

@Component({
  selector: 'app-users',
  imports: [ReactiveFormsModule],
  template: `
    <h1>Users</h1>
    <form class="card new row" [formGroup]="form" (ngSubmit)="create()">
      <div><label for="name">Name</label><input id="name" formControlName="name" /></div>
      <div><label for="email">Email</label><input id="email" type="email" formControlName="email" /></div>
      <div><label for="password">Password</label><input id="password" type="password" formControlName="password" /></div>
      <div>
        <label for="role">Role</label>
        <select id="role" formControlName="role">
          @for (r of roles; track r) {
            <option [value]="r">{{ r }}</option>
          }
        </select>
      </div>
      <button class="btn" type="submit" [disabled]="form.invalid">Add user</button>
    </form>
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }
    <div class="card">
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead>
        <tbody>
          @for (u of users(); track u._id) {
            <tr>
              <td>{{ u.name }}</td>
              <td>{{ u.email }}</td>
              <td>
                <select [value]="u.role" (change)="changeRole(u, $any($event.target).value)" aria-label="Role">
                  @for (r of roles; track r) {
                    <option [value]="r">{{ r }}</option>
                  }
                </select>
              </td>
              <td>
                <button class="btn ghost" (click)="toggle(u)">{{ u.active === false ? 'Enable' : 'Disable' }}</button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .new { margin-bottom: 16px; }
    td select { width: auto; }
  `,
})
export class UsersPage {
  private readonly api = inject(ApiService);
  protected readonly roles: Role[] = ['admin', 'manager', 'agent', 'user'];
  protected readonly users = signal<UserSummary[]>([]);
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    role: ['user' as Role],
  });

  constructor() {
    this.load();
  }

  load() {
    this.api.users().subscribe((u) => this.users.set(u));
  }

  create() {
    this.error.set('');
    this.api.createUser(this.form.getRawValue()).subscribe({
      next: () => {
        this.form.reset({ name: '', email: '', password: '', role: 'user' });
        this.load();
      },
      error: (err) => this.error.set(err.error?.message ?? 'Could not create user'),
    });
  }

  changeRole(user: UserSummary, role: Role) {
    this.api.updateUser(user._id, { role }).subscribe(() => this.load());
  }

  toggle(user: UserSummary) {
    this.api.updateUser(user._id, { active: user.active === false }).subscribe(() => this.load());
  }
}
