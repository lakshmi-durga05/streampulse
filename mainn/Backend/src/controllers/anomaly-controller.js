import axios from 'axios'
import { asyncHandler } from '../utils/Asynchandler.js'

export const anomalyDetect = asyncHandler(async (req, res) => {
  const url = process.env.ANOMALY_URL || 'http://localhost:8003/detect'
  try {
    const resp = await axios.post(url, req.body || {})
    return res.status(200).json(resp.data)
  } catch (e) {
    const code = e?.response?.status || 502
    return res.status(code).json({ error: 'anomaly_upstream_error' })
  }
})
