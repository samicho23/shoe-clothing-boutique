import express from 'express'
import { corsMiddleware } from './config/cors.js'
import { swaggerDocument } from './docs/swagger.js'
import { errorMiddleware } from './middlewares/error.middleware.js'
import { notFoundMiddleware } from './middlewares/notFound.middleware.js'
import { apiRoutes } from './routes/index.js'
import swaggerUi from 'swagger-ui-express'

export const app = express()
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
  customSiteTitle: 'Boutique API Documentation',
  customCss: `
    .swagger-ui .wrapper { max-width: 1800px; width: 96%; }
    .swagger-ui { font-size: 16px; }
    .swagger-ui .info .title { font-size: 2.25rem; }
    .swagger-ui .opblock-tag { font-size: 1.35rem; }
    .swagger-ui .opblock-summary { min-height: 48px; }
    .swagger-ui .opblock-summary-method { min-width: 90px; font-size: 1rem; }
    .swagger-ui .opblock-summary-path { font-size: 1rem; }
    @media (max-width: 640px) {
      .swagger-ui .wrapper { width: 94%; }
      .swagger-ui .opblock-summary-path { font-size: .875rem; }
    }
  `,
  swaggerOptions: {
    docExpansion: 'list',
    filter: true,
  },
}))
app.get('/api/docs.json', (_req, res) => res.json(swaggerDocument))
app.use(corsMiddleware)
app.use(express.json({ limit: '1mb' }))
app.get('/api/v1/health', (_req, res) => res.json({ status: 'ok', service: 'boutique-backend', timestamp: new Date().toISOString() }))
app.use('/api/v1', apiRoutes)
app.use(notFoundMiddleware)
app.use(errorMiddleware)
