import { Router } from "express";
import { db, predictionsTable } from "@workspace/db";
import { eq, desc, gte } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { formatPrediction } from "./assessments";

const router = Router();

router.get("/latest", requireAuth, async (req: AuthRequest, res) => {
  const [pred] = await db.select().from(predictionsTable)
    .where(eq(predictionsTable.userId, req.userId!))
    .orderBy(desc(predictionsTable.createdAt))
    .limit(1);
  if (!pred) { res.status(404).json({ error: "No predictions found" }); return; }
  res.json(formatPrediction(pred));
});

router.get("/history", requireAuth, async (req: AuthRequest, res) => {
  const days = parseInt(req.query.days as string) || 30;
  const since = new Date(Date.now() - days * 86400000);
  const predictions = await db.select().from(predictionsTable)
    .where(eq(predictionsTable.userId, req.userId!))
    .orderBy(desc(predictionsTable.createdAt))
    .limit(100);

  const recent = predictions.filter((p) => p.createdAt >= since);
  const all = recent.length > 0 ? recent : predictions.slice(0, 30);

  const avgRiskScore = all.length > 0 ? all.reduce((s, p) => s + p.riskScore, 0) / all.length : 0;

  let trend: "improving" | "stable" | "worsening" = "stable";
  if (all.length >= 3) {
    const half = Math.floor(all.length / 2);
    const older = all.slice(half).reduce((s, p) => s + p.riskScore, 0) / (all.length - half);
    const newer = all.slice(0, half).reduce((s, p) => s + p.riskScore, 0) / half;
    if (newer < older - 5) trend = "improving";
    else if (newer > older + 5) trend = "worsening";
  }

  res.json({ predictions: all.map(formatPrediction), averageRiskScore: parseFloat(avgRiskScore.toFixed(1)), trend });
});

export default router;
