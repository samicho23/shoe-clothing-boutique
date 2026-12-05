import { createHash, randomBytes } from 'node:crypto'
import { prisma } from '../../config/database.js'

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export const findPendingUserByEmail = (email: string) => prisma.user.findUnique({
  where: { email },
  select: { id: true, email: true, emailVerified: true, status: true },
})

export const createEmailVerificationToken = async (userId: string) => {
  const token = randomBytes(32).toString('hex')
  await prisma.$transaction([
    prisma.emailVerificationToken.deleteMany({ where: { userId, usedAt: null } }),
    prisma.emailVerificationToken.create({
      data: {
        userId,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    }),
  ])
  return token
}

export const consumeEmailVerificationToken = async (token: string) => {
  const tokenRecord = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: hashToken(token) },
  })
  const now = new Date()
  if (!tokenRecord || tokenRecord.usedAt || tokenRecord.expiresAt <= now) return false

  return prisma.$transaction(async (transaction) => {
    const claimed = await transaction.emailVerificationToken.updateMany({
      where: { id: tokenRecord.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    })
    if (claimed.count !== 1) return false

    const activated = await transaction.user.updateMany({
      where: { id: tokenRecord.userId, status: 'PENDING', emailVerified: false },
      data: { emailVerified: true, emailVerifiedAt: now, status: 'ACTIVE' },
    })
    if (activated.count !== 1) return false

    await transaction.emailVerificationToken.deleteMany({
      where: { userId: tokenRecord.userId, id: { not: tokenRecord.id } },
    })
    return true
  })
}
