import { sendEmail } from '../../lib/postmark.js'

export type VerificationEmail = {
  to: string
  verificationUrl: string
}

export interface VerificationProvider {
  sendVerificationEmail(message: VerificationEmail): Promise<void>
}

export const postmarkVerificationProvider: VerificationProvider = {
  async sendVerificationEmail({ to, verificationUrl }) {
    await sendEmail({
      to,
      subject: 'Verify your boutique account',
      htmlBody: `<p>Thanks for creating a boutique account.</p><p><a href="${verificationUrl}">Verify your email address</a></p><p>This link expires in 24 hours. If you did not create an account, you can ignore this email.</p>`,
      textBody: `Verify your email address: ${verificationUrl}\nThis link expires in 24 hours.`,
    })
  },
}
