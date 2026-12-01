import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Informe o e-mail')
    .email('Informe um e-mail válido')
    .max(180),
  password: z
    .string()
    .min(8, 'A senha deve ter pelo menos 8 caracteres')
    .max(72),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'O nome deve ter pelo menos 2 caracteres')
      .max(120, 'O nome deve ter no máximo 120 caracteres'),
    email: z
      .string()
      .trim()
      .min(1, 'Informe o e-mail')
      .email('Informe um e-mail válido')
      .max(180),
    password: z
      .string()
      .min(8, 'A senha deve ter pelo menos 8 caracteres')
      .max(72, 'A senha deve ter no máximo 72 caracteres')
      .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
        message: 'A senha deve conter letras e números',
      }),
    confirmPassword: z.string().min(1, 'Confirme a senha'),
    role: z.enum(['CLIENT', 'ORGANIZER', 'GATE']).default('CLIENT'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não coincidem',
    path: ['confirmPassword'],
  });

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
