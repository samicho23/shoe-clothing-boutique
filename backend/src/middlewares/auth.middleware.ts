import type { RequestHandler } from 'express'
import { verifyToken } from '../utils/jwt.js'
import { prisma } from '../config/database.js'

export const requireAuth: RequestHandler = async (req, res, next) => {
  const header = req.header('authorization')
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' })
    return
  }
  try {
    const tokenUser = verifyToken(header.slice(7))
    const user = await prisma.user.findUnique({
      where: { id: tokenUser.id },
      include: { roles: { include: { role: true } } },
    })
    if (!user || user.status !== 'ACTIVE' || !user.email) {
      res.status(401).json({ error: 'This account is not active' })
      return
    }
    const role = user.roles[0]?.role.name
    if (!role) {
      res.status(403).json({ error: 'No role is assigned to this account' })
      return
    }
    req.user = { id: user.id, email: user.email, name: `${user.firstName} ${user.lastName}`, role: role as typeof tokenUser.role }
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' })
  }
}
