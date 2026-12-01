import { Role, User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { env } from 'config/env';
import { prisma } from 'modules/prisma/prisma';
import { AppError } from 'shared/http/app-error';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserResponseDto } from './dto/user-response.dto';

class UsersService {
  async createClient(dto: CreateUserDto): Promise<User> {
    const normalizedEmail = dto.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new AppError(409, 'Já existe uma conta com este e-mail');
    }

    const passwordHash = await bcrypt.hash(dto.password, env.bcryptRounds);

    return prisma.user.create({
      data: {
        name: dto.name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: dto.role ?? Role.CLIENT,
      },
    });
  }

  /** Compatível com o fluxo antigo de register(name, email, password). */
  async createClientFromFields(
    name: string,
    email: string,
    password: string,
  ): Promise<User> {
    return this.createClient({ name, email, password });
  }

  async updateProfile(userId: string, dto: UpdateUserDto): Promise<User> {
    if (!dto.name?.trim()) {
      throw new AppError(400, 'Informe ao menos um campo para atualizar');
    }

    return prisma.user.update({
      where: { id: userId },
      data: {
        name: dto.name.trim(),
      },
    });
  }

  findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
  }

  findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  async findByIdOrThrow(id: string): Promise<User> {
    const user = await this.findById(id);

    if (!user) {
      throw new AppError(404, 'Usuário não encontrado');
    }

    return user;
  }

  toResponse(user: User): UserResponseDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}

export const usersService = new UsersService();
