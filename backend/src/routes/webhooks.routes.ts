import { Router } from 'express';
import { asyncHandler } from 'middlewares/async-handler';
import { validateDto } from 'middlewares/validate';
import { requireWebhookSecret } from 'middlewares/webhook-auth';
import { WebhookPaymentDto } from 'modules/payments/dto/webhook-payment.dto';
import { paymentsService } from 'modules/payments/payments.service';

export const webhooksRouter = Router();

/**
 * Webhook inbound do gateway Juntos Se Faz.
 * Header: X-Webhook-Secret: <WEBHOOK_SECRET>
 * Body: { id?, reference?, status, method?, pix_code? }
 */
webhooksRouter.post(
  '/juntosefaz',
  requireWebhookSecret,
  validateDto(WebhookPaymentDto),
  asyncHandler(async (req, res) => {
    const payment = await paymentsService.handleWebhook(req.body);
    res.status(200).json({
      received: true,
      paymentId: payment.id,
      status: payment.status,
      reservationStatus: payment.reservationStatus,
      message: payment.message,
    });
  }),
);
