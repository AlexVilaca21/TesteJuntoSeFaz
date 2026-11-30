import axios, { AxiosError, AxiosInstance } from 'axios';
import { env } from 'config/env';
import { AppError } from 'shared/http/app-error';
import {
  CreateGatewayPaymentInput,
  GatewayPaymentResponse,
} from './juntosefaz.types';

class JuntosSeFazService {
  private client(): AxiosInstance {
    const token = env.juntosSeFazToken?.trim();

    if (!token) {
      throw new AppError(
        502,
        'Falta configurar JUNTOS_SE_FAZ_TOKEN no backend/.env (token do sandbox).',
      );
    }

    return axios.create({
      baseURL: env.juntosSeFazApiUrl,
      timeout: 15_000,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });
  }

  private mapError(error: unknown): never {
    if (error instanceof AppError) {
      throw error;
    }

    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<{ error?: string }>;
      const status = axiosError.response?.status;
      const code = axiosError.response?.data?.error;

      if (status === 401 || code === 'invalid_token') {
        throw new AppError(
          502,
          'Token do gateway Juntos Se Faz inválido. Confira JUNTOS_SE_FAZ_TOKEN.',
        );
      }

      if (status === 503 || code === 'sandbox_unavailable') {
        throw new AppError(
          503,
          'Sandbox do gateway indisponível no momento. Tente de novo.',
        );
      }

      if (status === 429) {
        throw new AppError(
          429,
          'Limite de requisições do gateway excedido. Aguarde e tente de novo.',
        );
      }

      if (status === 400 || code === 'request_error') {
        throw new AppError(
          502,
          'O gateway rejeitou a requisição. Confira os dados do pagamento.',
        );
      }

      throw new AppError(
        502,
        'Falha ao comunicar com o gateway Juntos Se Faz. Tente novamente.',
      );
    }

    throw new AppError(
      502,
      'Falha ao comunicar com o gateway Juntos Se Faz. Tente novamente.',
    );
  }

  async createPayment(
    input: CreateGatewayPaymentInput,
  ): Promise<GatewayPaymentResponse> {
    try {
      const { data } = await this.client().post<GatewayPaymentResponse>(
        '/payments',
        input,
      );
      return data;
    } catch (error) {
      this.mapError(error);
    }
  }

  async getPayment(gatewayPaymentId: string): Promise<GatewayPaymentResponse> {
    try {
      const { data } = await this.client().get<GatewayPaymentResponse>(
        `/payments/${encodeURIComponent(gatewayPaymentId)}`,
      );
      return data;
    } catch (error) {
      this.mapError(error);
    }
  }

  async listPayments(reference?: string): Promise<GatewayPaymentResponse[]> {
    try {
      const { data } = await this.client().get<{
        data?: GatewayPaymentResponse[];
      }>('/payments', {
        params: reference ? { reference } : undefined,
      });

      if (Array.isArray(data)) {
        return data as unknown as GatewayPaymentResponse[];
      }

      return data.data ?? [];
    } catch (error) {
      this.mapError(error);
    }
  }

  async approvePayment(
    gatewayPaymentId: string,
    reason = 'confirmacao-checkout',
  ): Promise<GatewayPaymentResponse> {
    try {
      const { data } = await this.client().post<GatewayPaymentResponse>(
        `/payments/${encodeURIComponent(gatewayPaymentId)}/approve`,
        { reason },
      );
      return data;
    } catch (error) {
      this.mapError(error);
    }
  }

  async declinePayment(
    gatewayPaymentId: string,
    reason = 'recusa-checkout',
  ): Promise<GatewayPaymentResponse> {
    try {
      const { data } = await this.client().post<GatewayPaymentResponse>(
        `/payments/${encodeURIComponent(gatewayPaymentId)}/decline`,
        { reason },
      );
      return data;
    } catch (error) {
      this.mapError(error);
    }
  }
}

export const juntosSeFazService = new JuntosSeFazService();
