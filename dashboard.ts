import { Router } from "express";
import { db, assessmentsTable, predictionsTable } from "@workspace/db";
import { eq, desc, gte, and } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";

const router = Router();

router.get("/summary", requireAuth, async (req: AuthRequest, res) => {
  const uid = req.userId!;
  const allPreds = await db.select().from(predictionsTable)
    .where(eq(predictionsTable.userId, uid)).orderBy(desc(predictionsTable.createdAt));
  const allAssessments = await db.select().from(assessmentsTable).where(eq(assessmentsTable.userId, uid));

  const latest = allPreds[0];
  const totalAssessments = allAssessments.length;

  // Wellbeing index: inverse of riskScore (0-100)
  const wellbeingIndex = latest ? parseFloat((100 - latest.riskScore).toFixed(1)) : null;
  const mentalHealthScore = latest ? parseFloat((100 - latest.riskScore * 0.8).toFixed(1)) : null;

  // Streak: consecutive days with assessment
  let streakDays = 0;
  if (allAssessments.length > 0) {
    const sorted = allAssessments.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const today = new Date(); today.setHours(0, 0, 0, 0);
    let checkDay = new Date(today);
    for (const assessment of sorted) {
      const aDay = new Date(assessment.createdAt); aDay.setHours(0, 0, 0, 0);
      if (aDay.getTime() === checkDay.getTime()) {
        streakDays++;
        checkDay.setDate(checkDay.getDate() - 1);
      } else break;
    }
  }

  // Improvement rate: compare last 3 vs previous 3 predictions
  let improvementRate: number | null = null;
  if (allPreds.length >= 6) {
    const recent = allPreds.slice(0, 3);
    const older = allPreds.slice(3, 6);
    const recentAvg = recent.reduce((s, p) => s + p.riskScore, 0) / 3;
    const olderAvg = older.reduce((s, p) => s + p.riskScore, 0) / 3;
    improvementRate = parseFloat(((olderAvg - recentAvg) / olderAvg * 100).toFixed(1));
  }

  res.json({
    totalAssessments, currentStressLevel: latest?.stressLevel ?? null,
    currentRiskScore: latest?.riskScore ?? null, wellbeingIndex, mentalHealthScore,
    streakDays, lastAssessmentDate: latest?.createdAt.toISOString() ?? null, improvementRate,
  });
});

router.get("/trends", requireAuth, async (req: AuthRequest, res) => {
  const period = (req.query.period as string) || "month";
  const uid = req.userId!;
  const days = period === "week" ? 7 : period === "year" ? 365 : 30;
  const since = new Date(Date.now() - days * 86400000);

  const preds = await db.select().from(predictionsTable)
    .where(and(eq(predictionsTable.userId, uid), gte(predictionsTable.createdAt, since)))
    .orderBy(predictionsTable.createdAt);

  const points = preds.map((p) => ({
    date: p.createdAt.toISOString().slice(0, 10),
    riskScore: p.riskScore,
    stressLevel: p.stressLevel,
  }));

  const scores = preds.map((p) => p.riskScore);
  const avg = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  const min = scores.length > 0 ? Math.min(...scores) : 0;
  const max = scores.length > 0 ? Math.max(...scores) : 0;

  res.json({ period, points, average: parseFloat(avg.toFixed(1)), min: parseFloat(min.toFixed(1)), max: parseFloat(max.toFixed(1)) });
});

router.get("/category-scores", requireAuth, async (req: AuthRequest, res) => {
  const uid = req.userId!;
  const recent = await db.select().from(assessmentsTable)
    .where(eq(assessmentsTable.userId, uid)).orderBy(desc(assessmentsTable.createdAt)).limit(5);

  if (recent.length === 0) {
    res.json({ scores: [] }); return;
  }

  const avg = (key: keyof typeof recent[0]) =>
    recent.reduce((s, a) => s + (a[key] as number), 0) / recent.length;

  const scores = [
    { category: "academicPressure", averageScore: parseFloat(avg("academicPressure").toFixed(2)), label: "Academic Pressure" },
    { category: "financialStress", averageScore: parseFloat(avg("financialStress").toFixed(2)), label: "Financial Stress" },
    { category: "familyIssues", averageScore: parseFloat(avg("familyIssues").toFixed(2)), label: "Family Issues" },
    { category: "socialRelationships", averageScore: parseFloat(avg("socialRelationships").toFixed(2)), label: "Social Relationships" },
    { category: "sleepQuality", averageScore: parseFloat(avg("sleepQuality").toFixed(2)), label: "Sleep Quality" },
    { category: "physicalActivity", averageScore: parseFloat(avg("physicalActivity").toFixed(2)), label: "Physical Activity" },
    { category: "anxietySymptoms", averageScore: parseFloat(avg("anxietySymptoms").toFixed(2)), label: "Anxiety" },
    { category: "depressionSymptoms", averageScore: parseFloat(avg("depressionSymptoms").toFixed(2)), label: "Depression" },
    { category: "internetUsage", averageScore: parseFloat(avg("internetUsage").toFixed(2)), label: "Internet Usage" },
    { category: "examinationPressure", averageScore: parseFloat(avg("examinationPressure").toFixed(2)), label: "Exam Pressure" },
  ];
  res.json({ scores });
});

export default router;
