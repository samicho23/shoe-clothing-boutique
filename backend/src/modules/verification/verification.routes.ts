import { Router } from 'express'
import { validateBody } from '../../middlewares/validate.middleware.js'
import { resendEmailVerificationController, verifyEmailController } from './verification.controller.js'
import { resendEmailVerificationSchema, verifyEmailSchema } from './verification.validation.js'

export const verificationRoutes = Router()
verificationRoutes.post('/email/verify', validateBody(verifyEmailSchema), verifyEmailController)
verificationRoutes.post('/email/resend', validateBody(resendEmailVerificationSchema), resendEmailVerificationController)
