import type { Request, Response } from 'express'
import { resendEmailVerification, verifyEmail } from './verification.service.js'

export const verifyEmailController = async (req: Request, res: Response) => {
  const verified = await verifyEmail(req.body.token)
  if (!verified) {
    res.status(400).json({ error: 'This verification link is invalid, expired, or has already been used.' })
    return
  }
  res.json({ data: { message: 'Your email has been verified. You can now sign in.' } })
}

export const resendEmailVerificationController = async (req: Request, res: Response) => {
  await resendEmailVerification(req.body.email)
  res.json({ data: { message: 'If an unverified account exists for that email, a verification link has been sent.' } })
}
