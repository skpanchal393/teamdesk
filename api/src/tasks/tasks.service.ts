import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { QueryFilter, Model, Types } from 'mongoose';
import { AuthUser } from '../common/decorators';
import { Role } from '../common/role.enum';
import { Project } from '../projects/project.schema';
import { ProjectsService } from '../projects/projects.service';
import { CreateTaskDto, TaskQueryDto, UpdateTaskDto } from './task.dto';
import { Task } from './task.schema';

@Injectable()
export class TasksService {
  constructor(
    @InjectModel(Task.name) private readonly tasks: Model<Task>,
    @InjectModel(Project.name) private readonly projects: Model<Project>,
    private readonly projectsService: ProjectsService,
  ) {}

  async visibleProjectIds(user: AuthUser): Promise<Types.ObjectId[]> {
    const docs = await this.projects
      .find(this.projectsService.visibleFilter(user))
      .select('_id')
      .lean();
    return docs.map((d) => d._id);
  }

  async findAll(user: AuthUser, query: TaskQueryDto) {
    const filter: QueryFilter<Task> = {
      project: { $in: await this.visibleProjectIds(user) },
    };
    if (query.project) filter.project = new Types.ObjectId(query.project);
    if (query.status) filter.status = query.status;
    if (query.assignee)
      filter.assignee = new Types.ObjectId(
        query.assignee === 'me' ? user.sub : query.assignee,
      );

    if (query.project && !(await this.canSeeProject(query.project, user))) {
      throw new NotFoundException('Project not found');
    }
    return this.tasks
      .find(filter)
      .populate('assignee', 'name email')
      .populate('project', 'name')
      .sort({ dueDate: 1, createdAt: -1 })
      .lean();
  }

  async create(dto: CreateTaskDto, user: AuthUser) {
    const project = await this.projects.findById(dto.project);
    if (!project) throw new BadRequestException('Project does not exist');
    this.projectsService.assertCanManage(project.manager, user);
    return this.tasks.create({ ...dto, createdBy: user.sub });
  }

  async update(id: string, input: UpdateTaskDto, user: AuthUser) {
    const dto = definedOnly(input);
    const task = await this.tasks.findById(id);
    if (!task) throw new NotFoundException('Task not found');
    const project = await this.projects.findById(task.project);
    if (!project) throw new NotFoundException('Project not found');

    const isManager =
      user.role === Role.Admin ||
      (user.role === Role.Manager && project.manager.toString() === user.sub);

    if (!isManager) {
      // Agents may only move their own tasks through the workflow.
      const ownTask = task.assignee?.toString() === user.sub;
      const changed = Object.keys(dto);
      const onlyStatus =
        changed.length > 0 && changed.every((k) => k === 'status');
      if (user.role !== Role.Agent || !ownTask || !onlyStatus) {
        throw new ForbiddenException(
          'You can only update the status of tasks assigned to you',
        );
      }
    }

    Object.assign(task, dto);
    return task.save();
  }

  async remove(id: string, user: AuthUser) {
    const task = await this.tasks.findById(id);
    if (!task) throw new NotFoundException('Task not found');
    const project = await this.projects.findById(task.project);
    if (project) this.projectsService.assertCanManage(project.manager, user);
    await task.deleteOne();
    return { deleted: true };
  }

  private async canSeeProject(projectId: string, user: AuthUser) {
    return this.projects.exists({
      _id: projectId,
      ...this.projectsService.visibleFilter(user),
    });
  }
}

/** Validated DTOs carry every declared field; keep only the ones the client actually sent. */
function definedOnly<T extends object>(dto: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(dto).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}
