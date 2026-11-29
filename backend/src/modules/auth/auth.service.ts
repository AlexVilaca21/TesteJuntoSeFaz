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

/**
 * Hash bcrypt fixo só para equalizar o tempo de resposta
 * quando o e-mail não existe (mitiga enumeração por timing).
 */
const DUMMY_PASSWORD_HASH =
  '$2b$12$YWTb0ZE9lFUMZrQPqqp0q.cEj3kEFO9YtfBv1ZH7FBSz3.Vc1GsDa';

class AuthService {
  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await usersService.findByEmail(dto.email);
    const hash = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
    const passwordMatches = await bcrypt.compare(dto.password, hash);

    if (!user || !passwordMatches) {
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
    const user = await usersService.createClient(dto);

    return this.buildAuthResponse({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  }

  buildAuthResponse(user: AuthUser): AuthResponseDto {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      accessToken: jwt.sign(payload, env.jwtSecret, {
        expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
      }),
      tokenType: 'Bearer',
      expiresIn: env.jwtExpiresIn,
      user,
    };
  }
}

export const authService = new AuthService();
