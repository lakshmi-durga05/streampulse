from fastapi import FastAPI, Body
from pydantic import BaseModel
from typing import List, Any, Dict

app = FastAPI(title="Anomaly Detection Service")

class DetectRequest(BaseModel):
    features: List[float] = []
    context: Dict[str, Any] | None = None

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.post("/detect")
async def detect(req: DetectRequest = Body(default=None)):
    xs = req.features if req and req.features else []
    # Placeholder heuristic: anomaly if stddev is high or last value deviates from mean > 2x
    if not xs:
        return {"anomaly": False, "score": 0.0}
    mean = sum(xs)/len(xs)
    var = sum((x-mean)**2 for x in xs)/len(xs)
    std = var ** 0.5
    last = xs[-1]
    deviation = abs(last-mean)
    score = min(1.0, (deviation / (std+1e-6)) / 3.0)
    return {"anomaly": score > 0.6, "score": round(score, 3)}
