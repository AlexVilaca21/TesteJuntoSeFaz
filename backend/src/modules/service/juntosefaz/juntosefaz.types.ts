export type GatewayPaymentStatus =
  | 'pending'
  | 'approved'
  | 'declined'
  | 'failed';

export type GatewayPaymentMethod = 'pix' | 'card' | 'boleto';

export type CreateGatewayPaymentInput = {
  amount: number;
  currency: string;
  reference: string;
  method: GatewayPaymentMethod;
  description?: string;
  name?: string;
  email?: string;
  /** Sandbox: força o status na criação. */
  status?: GatewayPaymentStatus;
  metadata?: Record<string, unknown>;
};

export type GatewayPaymentResponse = {
  id: string;
  type?: string;
  amount?: number;
  currency?: string;
  reference?: string;
  method?: string;
  status: GatewayPaymentStatus | string;
  environment?: string;
  simulated?: boolean;
  created_at?: string;
  pix_code?: string;
  description?: string;
  [key: string]: unknown;
};

export type GatewayListResponse = {
  data: GatewayPaymentResponse[];
};
