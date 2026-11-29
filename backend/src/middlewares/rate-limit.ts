import rateLimit from 'express-rate-limit';

/** Limite mais rígido em login/cadastro contra brute force. */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    statusCode: 429,
    code: 'TOO_MANY_REQUESTS',
    message:
      'Muitas tentativas de autenticação. Aguarde alguns minutos e tente de novo.',
  },
});

/** Limite geral da API. */
export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    statusCode: 429,
    code: 'TOO_MANY_REQUESTS',
    message: 'Muitas requisições agora. Aguarde um instante e tente de novo.',
  },
});
