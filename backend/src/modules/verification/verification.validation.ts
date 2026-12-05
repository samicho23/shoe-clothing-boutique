import { z } from 'zod'

export const verifyEmailSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/i),
})

export const resendEmailVerificationSchema = z.object({
  email: z.string().email().transform((value) => value.toLowerCase()),
})
