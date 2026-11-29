import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import {
  PaymentMethodDto,
  SandboxPaymentStatusDto,
} from 'modules/payments/dto/create-payment.dto';

/**
 * Checkout de reserva via gateway Juntos Se Faz.
 * Use `status` no sandbox para forçar approved/declined/pending/failed.
 */
export class CreateReservationDto {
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

  @IsOptional()
  @IsEnum(SandboxPaymentStatusDto)
  status?: SandboxPaymentStatusDto;
}
