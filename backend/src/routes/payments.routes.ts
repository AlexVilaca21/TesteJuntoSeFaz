import { Router } from 'express';
import { authenticate, requireClient } from 'middlewares/auth';
import { asyncHandler } from 'middlewares/async-handler';
import { validateDto } from 'middlewares/validate';
import { CreatePaymentDto } from 'modules/payments/dto/create-payment.dto';
import { paymentsService } from 'modules/payments/payments.service';

export const paymentsRouter = Router();

paymentsRouter.post(
  '/',
  authenticate,
  requireClient,
  validateDto(CreatePaymentDto),
  asyncHandler(async (req, res) => {
    const payment = await paymentsService.create(req.user!.id, req.body);
    res.status(201).json(payment);
  }),
);

paymentsRouter.get(
  '/me',
  authenticate,
  requireClient,
  asyncHandler(async (req, res) => {
    res.json(await paymentsService.listMine(req.user!.id));
  }),
);

paymentsRouter.get(
  '/:id',
  authenticate,
  requireClient,
  asyncHandler(async (req, res) => {
    res.json(await paymentsService.getById(req.user!.id, String(req.params.id)));
  }),
);

paymentsRouter.post(
  '/:id/refresh',
  authenticate,
  requireClient,
  asyncHandler(async (req, res) => {
    res.json(
      await paymentsService.refreshFromGateway(
        req.user!.id,
        String(req.params.id),
      ),
    );
  }),
);

paymentsRouter.post(
  '/:id/approve',
  authenticate,
  requireClient,
  asyncHandler(async (req, res) => {
    res.json(
      await paymentsService.approveSandbox(req.user!.id, String(req.params.id)),
    );
  }),
);

paymentsRouter.post(
  '/:id/decline',
  authenticate,
  requireClient,
  asyncHandler(async (req, res) => {
    res.json(
      await paymentsService.declineSandbox(req.user!.id, String(req.params.id)),
    );
  }),
);

/** Sandbox: simula o callback webhook do gateway para este pagamento. */
paymentsRouter.post(
  '/:id/simulate-webhook',
  authenticate,
  requireClient,
  asyncHandler(async (req, res) => {
    const status = String(req.body?.status ?? 'approved') as
      | 'approved'
      | 'declined'
      | 'failed'
      | 'pending';

    res.json(
      await paymentsService.simulateWebhook(
        req.user!.id,
        String(req.params.id),
        status,
      ),
    );
  }),
);
