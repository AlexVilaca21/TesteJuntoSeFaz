import {
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class ValidateTicketDto {
  @ValidateIf((dto: ValidateTicketDto) => !dto.code)
  @IsString({ message: 'Informe o QR code ou o código do ingresso' })
  @MinLength(4)
  @MaxLength(512)
  qrPayload?: string;

  @ValidateIf((dto: ValidateTicketDto) => !dto.qrPayload)
  @IsString({ message: 'Informe o QR code ou o código do ingresso' })
  @MinLength(4)
  @MaxLength(64)
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  eventId?: string;
}
