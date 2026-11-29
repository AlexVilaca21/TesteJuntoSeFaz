import { Router } from 'express';
import { authenticate, requireGate } from 'middlewares/auth';
import { asyncHandler } from 'middlewares/async-handler';
import { validateDto } from 'middlewares/validate';
import { gateService } from 'modules/gate/gate.service';
import { ValidateTicketDto } from 'modules/tickets/dto/validate-ticket.dto';

export const gateRouter = Router();

gateRouter.use(authenticate, requireGate);

gateRouter.get(
  '/events',
  asyncHandler(async (_req, res) => {
    res.json(await gateService.listEvents());
  }),
);

gateRouter.post(
  '/validate',
  validateDto(ValidateTicketDto),
  asyncHandler(async (req, res) => {
    res.json(await gateService.validate(req.body));
  }),
);