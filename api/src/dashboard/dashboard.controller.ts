import { Controller, Get } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthUser, CurrentUser } from '../common/decorators';
import { Task, TaskStatus } from '../tasks/task.schema';
import { TasksService } from '../tasks/tasks.service';

@Controller('dashboard')
export class DashboardController {
  constructor(
    @InjectModel(Task.name) private readonly tasks: Model<Task>,
    private readonly tasksService: TasksService,
  ) {}

  @Get()
  async summary(@CurrentUser() user: AuthUser) {
    const projectIds = await this.tasksService.visibleProjectIds(user);
    const scope = { project: { $in: projectIds } };

    const byStatus = await this.tasks.aggregate<{
      _id: TaskStatus;
      count: number;
    }>([{ $match: scope }, { $group: { _id: '$status', count: { $sum: 1 } } }]);
    const statusCounts = Object.values(TaskStatus).reduce(
      (acc, s) => ({
        ...acc,
        [s]: byStatus.find((b) => b._id === s)?.count ?? 0,
      }),
      {} as Record<TaskStatus, number>,
    );

    const [overdue, myOpen] = await Promise.all([
      this.tasks.countDocuments({
        ...scope,
        status: { $ne: TaskStatus.Done },
        dueDate: { $lt: new Date() },
      }),
      this.tasks.countDocuments({
        ...scope,
        assignee: new Types.ObjectId(user.sub),
        status: { $ne: TaskStatus.Done },
      }),
    ]);

    return {
      projects: projectIds.length,
      tasksByStatus: statusCounts,
      overdue,
      myOpenTasks: myOpen,
    };
  }
}
