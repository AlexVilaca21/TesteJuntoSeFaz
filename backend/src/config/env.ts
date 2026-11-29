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
  get ticketQrSecret(): string {
    return required('TICKET_QR_SECRET');
  },
  get ticketmasterApiKey(): string | undefined {
    return process.env.TICKETMASTER_API_KEY || undefined;
  },
  get frontendOrigin(): string | undefined {
    return process.env.FRONTEND_ORIGIN || undefined;
  },
};