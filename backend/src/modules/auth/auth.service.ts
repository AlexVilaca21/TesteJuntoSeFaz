import * as bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from 'config/env';
import { usersService } from 'modules/users/users.service';
import { AppError } from 'shared/http/app-error';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { AuthUser } from './types/auth-user';

type JwtPayload = {
  sub: string;
  email: string;
  role: AuthUser['role'];
};

class AuthService {
  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await usersService.findByEmail(dto.email);

    if (!user) {
      throw new AppError(401, 'E-mail ou senha inválidos');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new AppError(401, 'E-mail ou senha inválidos');
    }

    return this.buildAuthResponse({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  }

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const user = await usersService.createClient(
      dto.name,
      dto.email,
      dto.password,
    );

    return this.buildAuthResponse({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  }

  private buildAuthResponse(user: AuthUser): AuthResponseDto {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      accessToken: jwt.sign(payload, env.jwtSecret, { expiresIn: '7d' }),
      user,
    };
  }
}

export const authService = new AuthService();