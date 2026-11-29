import { Router } from 'express';
import { authenticate } from 'middlewares/auth';
import { asyncHandler } from 'middlewares/async-handler';
import { usersService } from 'modules/users/users.service';

export const usersRouter = Router();

usersRouter.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await usersService.findByIdOrThrow(req.user!.id);
    res.json(usersService.toResponse(user));
  }),
);