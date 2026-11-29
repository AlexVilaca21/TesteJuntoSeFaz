import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export enum PaymentMethodDto {
  PIX = 'pix',
  CARD = 'card',
  BOLETO = 'boleto',
}

/** Status forçado no sandbox do gateway (docs Juntos Se Faz). */
export enum SandboxPaymentStatusDto {
  PENDING = 'pending',
  APPROVED = 'approved',
  DECLINED = 'declined',
  FAILED = 'failed',
}

export class CreatePaymentDto {
  @IsString()
  eventId: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(6)
  @IsUUID('4', { each: true })
  seatIds: string[];

  @IsOptional()
  @IsEnum(PaymentMethodDto)
  method?: PaymentMethodDto = PaymentMethodDto.PIX;

  /**
   * No sandbox, define o status retornado na criação.
   * Omitido = pending (com pix_code quando method=pix).
   */
  @IsOptional()
  @IsEnum(SandboxPaymentStatusDto)
  status?: SandboxPaymentStatusDto;
}
