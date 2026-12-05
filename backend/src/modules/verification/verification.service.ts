import { env } from '../../config/env.js'
import { logger } from '../../config/logger.js'
import { mockVerificationProvider } from './verification.mock.js'
import {
  consumeEmailVerificationToken,
  createEmailVerificationToken,
  findPendingUserByEmail,
} from './verification.repository.js'
import { postmarkVerificationProvider } from './verification.provider.js'

const sendVerificationLink = async (userId: string, email: string) => {
  const token = await createEmailVerificationToken(userId)
  const verificationUrl = `${env.FRONTEND_URL}/verify-email?token=${token}`
  const useMockProvider = env.NODE_ENV === 'development'
    && (!env.POSTMARK_SERVER_TOKEN || !env.POSTMARK_FROM_EMAIL)
  const provider = useMockProvider ? mockVerificationProvider : postmarkVerificationProvider

  await provider.sendVerificationEmail({ to: email, verificationUrl })
}

export const sendRegistrationVerification = (userId: string, email: string) =>
  sendVerificationLink(userId, email)

export const resendEmailVerification = async (email: string) => {
  const user = await findPendingUserByEmail(email)
  if (!user || user.status !== 'PENDING' || user.emailVerified || !user.email) return
  try {
    await sendVerificationLink(user.id, user.email)
  } catch (error) {
    logger.error('Email verification resend could not be sent', {
      error: error instanceof Error ? error.message : String(error),
    })
  }
}

export const verifyEmail = (token: string) => consumeEmailVerificationToken(token)
