import { Router } from 'express'
import { anomalyDetect } from '../controllers/anomaly-controller.js'

const router = Router()

router.post('/detect', anomalyDetect)

export default router
