import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { QueryFilter, Model, Types } from 'mongoose';
import { AuthUser } from '../common/decorators';
import { Role } from '../common/role.enum';
import { CreateProjectDto, UpdateProjectDto } from './project.dto';
import { Project } from './project.schema';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectModel(Project.name) private readonly projects: Model<Project>,
  ) {}

  /** Admins see everything; everyone else sees projects they manage or belong to. */
  visibleFilter(user: AuthUser): QueryFilter<Project> {
    if (user.role === Role.Admin) return {};
    const id = new Types.ObjectId(user.sub);
    return { $or: [{ manager: id }, { members: id }] };
  }

  /** Ids of every project the user may see. */
  async visibleIds(user: AuthUser): Promise<Types.ObjectId[]> {
    const docs = await this.projects
      .find(this.visibleFilter(user))
      .select('_id')
      .lean();
    return docs.map((d) => d._id);
  }

  async canSee(projectId: string, user: AuthUser): Promise<boolean> {
    return !!(await this.projects.exists({
      _id: projectId,
      ...this.visibleFilter(user),
    }));
  }

  findAll(user: AuthUser) {
    return this.projects
      .find(this.visibleFilter(user))
      .populate('manager', 'name email')
      .populate('members', 'name email role')
      .sort({ updatedAt: -1 })
      .lean();
  }

  async findOne(id: string, user: AuthUser) {
    const project = await this.projects
      .findOne({ _id: id, ...this.visibleFilter(user) })
      .populate('manager', 'name email')
      .populate('members', 'name email role')
      .lean();
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  create(dto: CreateProjectDto, user: AuthUser) {
    const manager =
      user.role === Role.Admin && dto.manager ? dto.manager : user.sub;
    return this.projects.create({ ...dto, manager });
  }

  async update(id: string, dto: UpdateProjectDto, user: AuthUser) {
    const project = await this.projects.findById(id);
    if (!project) throw new NotFoundException('Project not found');
    this.assertCanManage(project.manager, user);
    Object.assign(
      project,
      Object.fromEntries(
        Object.entries(dto).filter(([, v]) => v !== undefined),
      ),
    );
    return project.save();
  }

  async remove(id: string, user: AuthUser) {
    const project = await this.projects.findById(id);
    if (!project) throw new NotFoundException('Project not found');
    this.assertCanManage(project.manager, user);
    await project.deleteOne();
    return { deleted: true };
  }

  assertCanManage(managerId: Types.ObjectId, user: AuthUser) {
    if (user.role === Role.Admin) return;
    if (user.role === Role.Manager && managerId.toString() === user.sub) return;
    throw new ForbiddenException(
      'Only the project manager or an admin can change this project',
    );
  }
}
