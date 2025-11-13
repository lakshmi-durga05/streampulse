import express from 'express'
import dotenv from 'dotenv'
dotenv.config({
    path:'./.env'
})
import cors from 'cors'
import cookieparser from 'cookie-parser'
import { routes } from './src/routes/user-routes.js'
import Captainroute from './src/routes/captain-routes.js'
import maproutes from './src/routes/maps-routes.js'
import rideRoute from './src/routes/ride-routes.js' 
import insightsRoute from './src/routes/insights-routes.js'
import mlRoutes from './src/routes/ml-routes.js'
import anomalyRoutes from './src/routes/anomaly-routes.js'
import client from 'prom-client'
import axios from 'axios'




const userRoutes=routes
const app=express()
// Prometheus metrics setup
const register = new client.Registry()
client.collectDefaultMetrics({ register, prefix: 'backend_' })
const httpCounter = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method','route','code']
})
const httpDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method','route','code'],
  buckets: [0.025,0.05,0.1,0.2,0.5,1,2,5]
})
register.registerMetric(httpCounter)
register.registerMetric(httpDuration)
const mlUp = new client.Gauge({
  name: 'ml_service_up',
  help: 'ML service availability (1 up, 0 down)',
  labelNames: ['service']
})
register.registerMetric(mlUp)
app.use(cors({
    origin: (origin, cb) => {
      // Allow undefined origin for tools like curl or same-origin
      if (!origin) return cb(null, true)
      const allowed = [
        /^http:\/\/localhost:5173$/,
        /^http:\/\/localhost:5174$/,
        /^http:\/\/127\.0\.0\.1:5173$/,
        /^http:\/\/127\.0\.0\.1:5174$/
      ]
      const ok = allowed.some(re => re.test(origin))
      cb(ok ? null : new Error('Not allowed by CORS'), ok)
    },
    credentials: true,
    methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
    allowedHeaders: ['Content-Type','Authorization']
  }));
app.use(express.json())
app.use(cookieparser())
// Metrics middleware (place after json/cookies)
app.use((req,res,next)=>{
  const start = process.hrtime.bigint()
  res.on('finish', ()=>{
    const diffNs = Number(process.hrtime.bigint() - start)
    const sec = diffNs / 1e9
    const route = req.route?.path || req.path || 'unmatched'
    const labels = { method: req.method, route, code: String(res.statusCode) }
    httpCounter.inc(labels)
    httpDuration.observe(labels, sec)
  })
  next()
})
app.get('/', (req, res) => {
  res.status(200).send('Backend is running. Try /user/register, /user/login, or /maps/getSuggestion?input=New%20York');
})
app.use('/user',userRoutes)
app.use('/captain',Captainroute)
app.use('/maps',maproutes)
app.use('/ride',rideRoute)
app.use('/insights',insightsRoute)
app.use('/ml', mlRoutes)
app.use('/anomaly', anomalyRoutes)

// Periodically check ML services and update Prometheus gauges (additive; no route behavior changes)
const CHECK_MS = 15000
async function checkMLServices(){
  const checks = [
    { name: 'forecast', url: process.env.ML_FORECAST_URL || 'http://localhost:8000/forecast' },
    { name: 'accept', url: process.env.PREDICT_URL || 'http://localhost:8002/predict' },
    { name: 'anomaly', url: process.env.ANOMALY_URL || 'http://localhost:8003/health' },
  ]
  await Promise.all(checks.map(async (c)=>{
    try{
      await axios({ method:'get', url: c.url, timeout: 1000 })
      mlUp.set({ service: c.name }, 1)
    }catch{
      mlUp.set({ service: c.name }, 0)
    }
  }))
}
setInterval(checkMLServices, CHECK_MS)
checkMLServices().catch(()=>{})

// Prometheus metrics endpoint
app.get('/metrics', async (_req, res) => {
  try{
    res.set('Content-Type', register.contentType)
    res.end(await register.metrics())
  }catch(err){
    res.status(500).send('metrics_error')
  }
})

app.get('/healthz', (_req, res) => {
  res.status(200).send('OK')
})

export {app} 
