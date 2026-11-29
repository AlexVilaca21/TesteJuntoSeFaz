import { Router } from 'express';
import { authenticate } from 'middlewares/auth';
import { asyncHandler } from 'middlewares/async-handler';
import { validateDto } from 'middlewares/validate';
import { authService } from 'modules/auth/auth.service';
import { LoginDto } from 'modules/auth/dto/login.dto';
import { RegisterDto } from 'modules/auth/dto/register.dto';
import { usersService } from 'modules/users/users.service';

export const authRouter = Router();

authRouter.post(
  '/login',
  validateDto(LoginDto),
  asyncHandler(async (req, res) => {
    res.json(await authService.login(req.body));
  }),
);

authRouter.post(
  '/register',
  validateDto(RegisterDto),
  asyncHandler(async (req, res) => {
    res.json(await authService.register(req.body));
  }),
);

authRouter.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await usersService.findByIdOrThrow(req.user!.id);
    res.json(usersService.toResponse(user));
  }),
);