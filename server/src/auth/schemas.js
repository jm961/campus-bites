import { z } from 'zod';

const email = z.string().trim().max(254).toLowerCase().pipe(z.email());
const loginPassword = z.string().min(1).max(128);

export const loginSchema = z.strictObject({ email, password: loginPassword });

export const signupSchema = z.strictObject({
  name: z.string().trim().min(2).max(80),
  email,
  password: loginPassword.min(12),
});
