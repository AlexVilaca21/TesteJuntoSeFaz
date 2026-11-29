import { AuthUser } from '../types/auth-user';

export class AuthResponseDto {
  /** JWT para Authorization: Bearer <token> em todas as rotas protegidas. */
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: AuthUser;
}
