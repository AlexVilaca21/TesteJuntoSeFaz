import { Role } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @IsString()
  @MinLength(2, { message: 'O nome deve ter pelo menos 2 caracteres' })
  @MaxLength(120, { message: 'O nome deve ter no máximo 120 caracteres' })
  name: string;

  @IsEmail({}, { message: 'Informe um e-mail válido' })
  @MaxLength(180)
  email: string;

  @IsString()
  @MinLength(8, { message: 'A senha deve ter pelo menos 8 caracteres' })
  @MaxLength(72, { message: 'A senha deve ter no máximo 72 caracteres' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'A senha deve conter letras e números',
  })
  password: string;

  /** Demo/desafio: permite criar organizador ou portaria pelo cadastro. */
  @IsOptional()
  @IsEnum(Role, { message: 'Papel inválido' })
  role?: Role;
}
