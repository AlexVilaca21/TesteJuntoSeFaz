import { Router } from 'express';
import { authenticate, requireClient } from 'middlewares/auth';
import { asyncHandler } from 'middlewares/async-handler';
import { validateDto } from 'middlewares/validate';
import { CreateReservationDto } from 'modules/reservations/dto/create-reservation.dto';
import { reservationsService } from 'modules/reservations/reservations.service';

export const reservationsRouter = Router();

reservationsRouter.post(
  '/',
  authenticate,
  requireClient,
  validateDto(CreateReservationDto),
  asyncHandler(async (req, res) => {
    res.json(await reservationsService.create(req.user!.id, req.body));
  }),
);