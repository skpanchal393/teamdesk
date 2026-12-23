import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { Model } from 'mongoose';
import { CreateUserDto, UpdateUserDto } from './user.dto';
import { User, UserDocument } from './user.schema';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly users: Model<User>) {}

  findAll() {
    return this.users.find().sort({ createdAt: -1 }).lean();
  }

  async findById(id: string) {
    const user = await this.users.findById(id).lean();
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.users
      .findOne({ email: email.toLowerCase() })
      .select('+passwordHash')
      .exec();
  }

  async create(dto: CreateUserDto) {
    const exists = await this.users.exists({ email: dto.email.toLowerCase() });
    if (exists)
      throw new ConflictException('A user with this email already exists');
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const created = await this.users.create({ ...dto, passwordHash });
    const safe: Partial<User> = created.toObject();
    delete safe.passwordHash;
    return safe;
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.users
      .findByIdAndUpdate(id, dto, { new: true })
      .lean();
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async remove(id: string) {
    const res = await this.users.findByIdAndDelete(id);
    if (!res) throw new NotFoundException('User not found');
    return { deleted: true };
  }
}
