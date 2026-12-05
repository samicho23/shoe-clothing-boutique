import { logger } from '../../config/logger.js'
import type { VerificationProvider } from './verification.provider.js'

export const mockVerificationProvider: VerificationProvider = {
  async sendVerificationEmail({ to, verificationUrl }) {
    logger.info('Development email verification link', { email: to, verificationUrl })
  },
}
