import { Router } from 'express';
import { authenticate } from 'middlewares/auth';
import { asyncHandler } from 'middlewares/async-handler';
import { authRateLimiter } from 'middlewares/rate-limit';
import { validateDto } from 'middlewares/validate';
import { authService } from 'modules/auth/auth.service';
import { CreateUserDto } from 'modules/users/dto/create-user.dto';
import { UpdateUserDto } from 'modules/users/dto/update-user.dto';
import { usersService } from 'modules/users/users.service';

export const usersRouter = Router();

/**
 * Cria conta de cliente e já devolve JWT (Bearer)
 * para usar nas demais chamadas autenticadas.
 */
usersRouter.post(
  '/',
  authRateLimiter,
  validateDto(CreateUserDto),
  asyncHandler(async (req, res) => {
    const user = await usersService.createClient(req.body);
    res.status(201).json(
      authService.buildAuthResponse({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      }),
    );
  }),
);

usersRouter.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await usersService.findByIdOrThrow(req.user!.id);
    res.json(usersService.toResponse(user));
  }),
);

usersRouter.patch(
  '/me',
  authenticate,
  validateDto(UpdateUserDto),
  asyncHandler(async (req, res) => {
    const user = await usersService.updateProfile(req.user!.id, req.body);
    res.json(usersService.toResponse(user));
  }),
);
