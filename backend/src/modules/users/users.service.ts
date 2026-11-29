import { Role, User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { prisma } from 'modules/prisma/prisma';
import { AppError } from 'shared/http/app-error';
import { UserResponseDto } from './dto/user-response.dto';

class UsersService {
  async createClient(
    name: string,
    email: string,
    password: string,
  ): Promise<User> {
    const normalizedEmail = email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new AppError(409, 'Já existe uma conta com este e-mail');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    return prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: Role.CLIENT,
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