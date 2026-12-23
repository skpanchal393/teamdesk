export type Role = 'admin' | 'manager' | 'agent' | 'user';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface SessionUser {
  sub: string;
  email: string;
  name: string;
  role: Role;
}

export interface UserSummary {
  _id: string;
  name: string;
  email: string;
  role: Role;
  active?: boolean;
}

export interface Project {
  _id: string;
  name: string;
  description: string;
  status: 'active' | 'on_hold' | 'completed';
  manager: UserSummary;
  members: UserSummary[];
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  project: { _id: string; name: string } | string;
  assignee: UserSummary | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
}

export interface DashboardSummary {
  projects: number;
  tasksByStatus: Record<TaskStatus, number>;
  overdue: number;
  myOpenTasks: number;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  review: 'Review',
  done: 'Done',
};
