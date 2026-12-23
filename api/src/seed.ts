/**
 * Seeds demo users, projects and tasks.
 * Usage: npm run seed   (reads MONGODB_URI from .env)
 */
import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { Role } from './common/role.enum';
import { ProjectSchema } from './projects/project.schema';
import { TaskPriority, TaskSchema, TaskStatus } from './tasks/task.schema';
import { UserSchema } from './users/user.schema';

async function run() {
  await mongoose.connect(
    process.env.MONGODB_URI ?? 'mongodb://localhost:27017/teamdesk',
  );
  const User = mongoose.model('User', UserSchema);
  const Project = mongoose.model('Project', ProjectSchema);
  const Task = mongoose.model('Task', TaskSchema);

  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
  ]);
  const passwordHash = await bcrypt.hash('Password@123', 10);

  const [admin, manager, agent, client] = await User.create([
    {
      name: 'Asha Admin',
      email: 'admin@teamdesk.dev',
      role: Role.Admin,
      passwordHash,
    },
    {
      name: 'Manav Manager',
      email: 'manager@teamdesk.dev',
      role: Role.Manager,
      passwordHash,
    },
    {
      name: 'Arjun Agent',
      email: 'agent@teamdesk.dev',
      role: Role.Agent,
      passwordHash,
    },
    {
      name: 'Uma User',
      email: 'user@teamdesk.dev',
      role: Role.User,
      passwordHash,
    },
  ]);

  const portal = await Project.create({
    name: 'Customer Portal Revamp',
    description:
      'Move the customer portal to Angular 20 with a new design system.',
    manager: manager._id,
    members: [agent._id, client._id],
  });
  const api = await Project.create({
    name: 'Billing API',
    description: 'NestJS service for invoices and payment webhooks.',
    manager: manager._id,
    members: [agent._id],
  });

  const day = 24 * 60 * 60 * 1000;
  await Task.create([
    {
      title: 'Set up Angular workspace',
      project: portal._id,
      assignee: agent._id,
      status: TaskStatus.Done,
      priority: TaskPriority.High,
      createdBy: manager._id,
    },
    {
      title: 'Build login and route guards',
      project: portal._id,
      assignee: agent._id,
      status: TaskStatus.InProgress,
      priority: TaskPriority.High,
      dueDate: new Date(Date.now() + 2 * day),
      createdBy: manager._id,
    },
    {
      title: 'Dashboard charts',
      project: portal._id,
      assignee: agent._id,
      status: TaskStatus.Todo,
      priority: TaskPriority.Medium,
      dueDate: new Date(Date.now() + 7 * day),
      createdBy: manager._id,
    },
    {
      title: 'Invoice PDF endpoint',
      project: api._id,
      assignee: agent._id,
      status: TaskStatus.Review,
      priority: TaskPriority.Medium,
      dueDate: new Date(Date.now() - day),
      createdBy: admin._id,
    },
    {
      title: 'Payment webhook retries',
      project: api._id,
      status: TaskStatus.Todo,
      priority: TaskPriority.Low,
      createdBy: manager._id,
    },
  ]);

  console.log('Seeded: 4 users (password: Password@123), 2 projects, 5 tasks');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
