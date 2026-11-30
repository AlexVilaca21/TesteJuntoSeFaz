import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/**
 * Payload esperado do webhook de pagamento (estilo gateway → LugarCerto).
 * No sandbox da Juntos Se Faz não há disparo real; usamos este contrato
 * para receber notificações e também para simular no ambiente de testes.
 */
export class WebhookPaymentDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  id?: string;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(180)
  reference?: string;

  @IsString()
  @IsIn(['pending', 'approved', 'declined', 'failed'])
  status: 'pending' | 'approved' | 'declined' | 'failed';

  @IsOptional()
  @IsString()
  @MaxLength(40)
  method?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  pix_code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  environment?: string;

  @IsOptional()
  simulated?: boolean;
}
