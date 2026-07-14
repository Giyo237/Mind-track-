import { Router } from "express";
import { db, assessmentsTable, predictionsTable, notificationsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { SubmitAssessmentBody } from "@workspace/api-zod";
import { predictStress } from "../lib/ml-predict";

const router = Router();

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const limit = parseInt(req.query.limit as string) || 20;
  const offset = parseInt(req.query.offset as string) || 0;
  const all = await db.select().from(assessmentsTable)
    .where(eq(assessmentsTable.userId, req.userId!))
    .orderBy(desc(assessmentsTable.createdAt))
    .limit(limit).offset(offset);
  const total = (await db.select().from(assessmentsTable).where(eq(assessmentsTable.userId, req.userId!))).length;
  res.json({ assessments: all.map(formatAssessment), total });
});

router.post("/", requireAuth, async (req: AuthRequest, res) => {
  const parsed = SubmitAssessmentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const data = parsed.data;
  const [assessment] = await db.insert(assessmentsTable).values({ userId: req.userId!, ...data }).returning();
  const result = predictStress(data);

  const [prediction] = await db.insert(predictionsTable).values({
    userId: req.userId!, assessmentId: assessment.id,
    stressLevel: result.stressLevel, confidenceScore: result.confidenceScore,
    riskScore: result.riskScore, modelScores: result.modelScores,
  }).returning();

  // Create notification based on stress level
  if (result.stressLevel === "high") {
    await db.insert(notificationsTable).values({
      userId: req.userId!, type: "alert",
      title: "High Stress Detected",
      message: "Your latest assessment indicates high stress. Consider reaching out to a counselor.",
    });
  } else if (result.stressLevel === "moderate") {
    await db.insert(notificationsTable).values({
      userId: req.userId!, type: "tip",
      title: "Moderate Stress Level",
      message: "Your stress is moderate. Check your recommendations for helpful strategies.",
    });
  }

  res.status(201).json({ assessment: formatAssessment(assessment), prediction: formatPrediction(prediction) });
});

router.get("/:id", requireAuth, async (req: AuthRequest, res) => {
  const id = parseInt(req.params["id"] as string);
  const [assessment] = await db.select().from(assessmentsTable)
    .where(and(eq(assessmentsTable.id, id), eq(assessmentsTable.userId, req.userId!)));
  if (!assessment) { res.status(404).json({ error: "Assessment not found" }); return; }
  const [prediction] = await db.select().from(predictionsTable)
    .where(eq(predictionsTable.assessmentId, id)).orderBy(desc(predictionsTable.createdAt));
  res.json({ assessment: formatAssessment(assessment), prediction: prediction ? formatPrediction(prediction) : null });
});

function formatAssessment(a: typeof assessmentsTable.$inferSelect) {
  return {
    id: a.id, userId: a.userId, academicPressure: a.academicPressure, financialStress: a.financialStress,
    familyIssues: a.familyIssues, socialRelationships: a.socialRelationships, sleepQuality: a.sleepQuality,
    physicalActivity: a.physicalActivity, anxietySymptoms: a.anxietySymptoms, depressionSymptoms: a.depressionSymptoms,
    internetUsage: a.internetUsage, examinationPressure: a.examinationPressure, notes: a.notes,
    createdAt: a.createdAt.toISOString(),
  };
}

function formatPrediction(p: typeof predictionsTable.$inferSelect) {
  return {
    id: p.id, userId: p.userId, assessmentId: p.assessmentId, stressLevel: p.stressLevel,
    confidenceScore: p.confidenceScore, riskScore: p.riskScore, modelScores: p.modelScores,
    createdAt: p.createdAt.toISOString(),
  };
}

export { formatAssessment, formatPrediction };
export default router;
