import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { DashboardSummary, Project, Role, Task, TaskPriority, TaskStatus, UserSummary } from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  dashboard() {
    return this.http.get<DashboardSummary>(`${this.base}/dashboard`);
  }

  projects() {
    return this.http.get<Project[]>(`${this.base}/projects`);
  }

  project(id: string) {
    return this.http.get<Project>(`${this.base}/projects/${id}`);
  }

  createProject(body: { name: string; description?: string; members?: string[] }) {
    return this.http.post<Project>(`${this.base}/projects`, body);
  }

  tasks(filter: { project?: string; status?: TaskStatus; assignee?: string } = {}) {
    let params = new HttpParams();
    Object.entries(filter).forEach(([k, v]) => v && (params = params.set(k, v)));
    return this.http.get<Task[]>(`${this.base}/tasks`, { params });
  }

  createTask(body: { title: string; project: string; assignee?: string; priority?: TaskPriority; dueDate?: string }) {
    return this.http.post<Task>(`${this.base}/tasks`, body);
  }

  updateTask(id: string, body: Partial<{ status: TaskStatus; assignee: string; priority: TaskPriority }>) {
    return this.http.patch<Task>(`${this.base}/tasks/${id}`, body);
  }

  deleteTask(id: string) {
    return this.http.delete(`${this.base}/tasks/${id}`);
  }

  users() {
    return this.http.get<UserSummary[]>(`${this.base}/users`);
  }

  createUser(body: { name: string; email: string; password: string; role: Role }) {
    return this.http.post<UserSummary>(`${this.base}/users`, body);
  }

  updateUser(id: string, body: Partial<{ role: Role; active: boolean }>) {
    return this.http.patch<UserSummary>(`${this.base}/users/${id}`, body);
  }
}
