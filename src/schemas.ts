import { z } from 'zod';

export const loginSchema = z.object({
  identifier: z.string().min(1, 'Email, username, or employee ID is required'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;