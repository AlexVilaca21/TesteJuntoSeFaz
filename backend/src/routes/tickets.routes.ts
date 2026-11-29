import { Router } from 'express';
import {
  authenticate,
  requireClient,
  requireGate,
} from 'middlewares/auth';
import { asyncHandler } from 'middlewares/async-handler';
import { validateDto } from 'middlewares/validate';
import { ShareTokenParamDto } from 'modules/tickets/dto/share-token-param.dto';
import { ValidateTicketDto } from 'modules/tickets/dto/validate-ticket.dto';
import { ticketsService } from 'modules/tickets/tickets.service';
import { routeParam } from 'shared/utils/route-param';

export const ticketsRouter = Router();

ticketsRouter.get(
  '/me',
  authenticate,
  requireClient,
  asyncHandler(async (req, res) => {
    res.json(await ticketsService.listMine(req.user!.id));
  }),
);

/** Público: só dados de exibição — nunca QR/código/shareToken. */
ticketsRouter.get(
  '/shared/:token',
  validateDto(ShareTokenParamDto, 'params'),
  asyncHandler(async (req, res) => {
    res.json(await ticketsService.findByShareToken(routeParam(req, 'token')));
  }),
);

ticketsRouter.post(
  '/validate',
  authenticate,
  requireGate,
  validateDto(ValidateTicketDto),
  asyncHandler(async (req, res) => {
    res.json(await ticketsService.validate(req.body));
  }),
);

ticketsRouter.post(
  '/:id/share',
  authenticate,
  requireClient,
  asyncHandler(async (req, res) => {
    res.json(await ticketsService.share(routeParam(req, 'id'), req.user!.id));
  }),
);

ticketsRouter.post(
  '/:id/cancel',
  authenticate,
  requireClient,
  asyncHandler(async (req, res) => {
    res.json(await ticketsService.cancel(routeParam(req, 'id'), req.user!.id));
  }),
);

ticketsRouter.get(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    res.json(await ticketsService.findOne(routeParam(req, 'id'), req.user!));
  }),
);
