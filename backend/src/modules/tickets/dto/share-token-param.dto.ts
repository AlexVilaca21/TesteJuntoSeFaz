import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

/** Token opaco do link público — só hex, sem caracteres especiais. */
export class ShareTokenParamDto {
  @IsString()
  @MinLength(16)
  @MaxLength(128)
  @Matches(/^[a-f0-9]+$/i, {
    message: 'Token de compartilhamento inválido',
  })
  token: string;
}
