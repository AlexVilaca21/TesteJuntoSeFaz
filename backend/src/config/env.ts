import { config } from 'dotenv';
import { join } from 'path';

config({ path: join(__dirname, '..', '..', '.env') });
config({ path: join(process.cwd(), '.env') });

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

export const env = {
  get port(): number {
    return Number(process.env.PORT ?? 3000);
  },
  get databaseUrl(): string {
    return required('DATABASE_URL');
  },
  get jwtSecret(): string {
    return required('JWT_SECRET');
  },
  get jwtExpiresIn(): string {
    return process.env.JWT_EXPIRES_IN?.trim() || '7d';
  },
  get bcryptRounds(): number {
    const rounds = Number(process.env.BCRYPT_ROUNDS ?? 12);
    return Number.isFinite(rounds) && rounds >= 10 ? rounds : 12;
  },
  get ticketQrSecret(): string {
    return required('TICKET_QR_SECRET');
  },
  get nodeEnv(): string {
    return process.env.NODE_ENV ?? 'development';
  },
  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  },

  get ticketmasterApiKey(): string | undefined {
    return process.env.TICKETMASTER_API_KEY || undefined;
  },
  get frontendOrigin(): string | undefined {
    return process.env.FRONTEND_ORIGIN || undefined;
  },
  get juntosSeFazApiUrl(): string {
    return (
      process.env.JUNTOS_SE_FAZ_API_URL ??
      'https://www.juntosefaz.com.br/gateway/api/v1'
    );
  },
  get juntosSeFazToken(): string {
    return process.env.JUNTOS_SE_FAZ_TOKEN?.trim() ?? '';
  },

  /** Segredo compartilhado para POST /api/webhooks/juntosefaz */
  get webhookSecret(): string {
    return process.env.WEBHOOK_SECRET?.trim() ?? '';
  },
};