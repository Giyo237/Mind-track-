import { Router } from "express";
import { db, usersTable, profilesTable, assessmentsTable, predictionsTable } from "@workspace/db";
import { eq, desc, gte, ilike, and, sql } from "drizzle-orm";
import { requireAdmin, type AuthRequest } from "../middlewares/auth";
import bcrypt from "bcryptjs";
import { formatAssessment, formatPrediction } from "./assessments";

const router = Router();

router.get("/stats", requireAdmin, async (_req, res) => {
  const students = await db.select().from(usersTable).where(eq(usersTable.role, "student"));
  const totalStudents = students.length;

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayAssessments = await db.select().from(assessmentsTable)
    .where(gte(assessmentsTable.createdAt, today));
  const assessmentsToday = todayAssessments.length;

  const weekAgo = new Date(Date.now() - 7 * 86400000);
  const weekAssessments = await db.select().from(assessmentsTable)
    .where(gte(assessmentsTable.createdAt, weekAgo));
  const activeStudentIds = new Set(weekAssessments.map((a) => a.userId));
  const activeThisWeek = activeStudentIds.size;

  // Latest prediction per student
  const allPreds = await db.select().from(predictionsTable).orderBy(desc(predictionsTable.createdAt));
  const latestPerStudent = new Map<number, typeof allPreds[0]>();
  for (const p of allPreds) {
    if (!latestPerStudent.has(p.userId)) latestPerStudent.set(p.userId, p);
  }
  const latestPreds = Array.from(latestPerStudent.values());
  const highStressCount = latestPreds.filter((p) => p.stressLevel === "high").length;
  const moderateStressCount = latestPreds.filter((p) => p.stressLevel === "moderate").length;
  const lowStressCount = latestPreds.filter((p) => p.stressLevel === "low").length;
  const avgRiskScore = latestPreds.length > 0 ? parseFloat((latestPreds.reduce((s, p) => s + p.riskScore, 0) / latestPreds.length).toFixed(1)) : 0;
  const recentAlerts = latestPreds.filter((p) => p.stressLevel === "high").length;

  res.json({ totalStudents, assessmentsToday, highStressCount, moderateStressCount, lowStressCount, activeThisWeek, avgRiskScore, recentAlerts });
});

router.get("/students", requireAdmin, async (req: AuthRequest, res) => {
  const search = req.query.search as string | undefined;
  const stressFilter = req.query.stressLevel as string | undefined;
  const limit = parseInt(req.query.limit as string) || 50;
  const offset = parseInt(req.query.offset as string) || 0;

  let students = await db.select().from(usersTable).where(eq(usersTable.role, "student"));
  if (search) {
    const lower = search.toLowerCase();
    students = students.filter((s) => s.name.toLowerCase().includes(lower) || s.email.toLowerCase().includes(lower));
  }

  const profiles = await db.select().from(profilesTable);
  const profileMap = new Map(profiles.map((p) => [p.userId, p]));

  const allPreds = await db.select().from(predictionsTable).orderBy(desc(predictionsTable.createdAt));
  const latestPredMap = new Map<number, typeof allPreds[0]>();
  for (const p of allPreds) {
    if (!latestPredMap.has(p.userId)) latestPredMap.set(p.userId, p);
  }

  const assessmentCounts = await db.select().from(assessmentsTable);
  const countMap = new Map<number, number>();
  for (const a of assessmentCounts) {
    countMap.set(a.userId, (countMap.get(a.userId) ?? 0) + 1);
  }

  let result = students.map((s) => {
    const pred = latestPredMap.get(s.id);
    const profile = profileMap.get(s.id);
    return {
      id: s.id, name: s.name, email: s.email,
      faculty: profile?.faculty ?? null,
      latestStressLevel: pred?.stressLevel ?? null,
      latestRiskScore: pred?.riskScore ?? null,
      assessmentCount: countMap.get(s.id) ?? 0,
      lastActive: pred?.createdAt.toISOString() ?? null,
    };
  });

  if (stressFilter) result = result.filter((r) => r.latestStressLevel === stressFilter);

  const total = result.length;
  const paginated = result.slice(offset, offset + limit);
  res.json({ students: paginated, total });
});

router.get("/students/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!user) { res.status(404).json({ error: "Student not found" }); return; }
  const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.userId, id));
  const assessments = await db.select().from(assessmentsTable)
    .where(eq(assessmentsTable.userId, id)).orderBy(desc(assessmentsTable.createdAt)).limit(20);
  const predictions = await db.select().from(predictionsTable)
    .where(eq(predictionsTable.userId, id)).orderBy(desc(predictionsTable.createdAt)).limit(20);

  res.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role, createdAt: user.createdAt.toISOString() },
    profile: profile ? { id: profile.id, userId: profile.userId, name: profile.name, age: profile.age, gender: profile.gender, faculty: profile.faculty, department: profile.department, level: profile.level, phone: profile.phone, bio: profile.bio, avatarUrl: profile.avatarUrl } : null,
    assessments: assessments.map(formatAssessment),
    predictions: predictions.map(formatPrediction),
  });
});

router.get("/trends", requireAdmin, async (req, res) => {
  const period = (req.query.period as string) || "month";
  const days = period === "week" ? 7 : period === "year" ? 365 : 30;
  const since = new Date(Date.now() - days * 86400000);

  const preds = await db.select().from(predictionsTable)
    .where(gte(predictionsTable.createdAt, since))
    .orderBy(predictionsTable.createdAt);

  // Group by date
  const byDate = new Map<string, typeof preds>();
  for (const p of preds) {
    const date = p.createdAt.toISOString().slice(0, 10);
    if (!byDate.has(date)) byDate.set(date, []);
    byDate.get(date)!.push(p);
  }

  const points = Array.from(byDate.entries()).map(([date, ps]) => ({
    date,
    highCount: ps.filter((p) => p.stressLevel === "high").length,
    moderateCount: ps.filter((p) => p.stressLevel === "moderate").length,
    lowCount: ps.filter((p) => p.stressLevel === "low").length,
    avgRiskScore: parseFloat((ps.reduce((s, p) => s + p.riskScore, 0) / ps.length).toFixed(1)),
  }));

  res.json({ period, points });
});

router.get("/reports/stress-distribution", requireAdmin, async (_req, res) => {
  const allPreds = await db.select().from(predictionsTable).orderBy(desc(predictionsTable.createdAt));
  const latestPerStudent = new Map<number, typeof allPreds[0]>();
  for (const p of allPreds) {
    if (!latestPerStudent.has(p.userId)) latestPerStudent.set(p.userId, p);
  }
  const latestPreds = Array.from(latestPerStudent.values());
  const total = latestPreds.length;
  const counts = { low: 0, moderate: 0, high: 0 };
  for (const p of latestPreds) counts[p.stressLevel as keyof typeof counts]++;
  const distribution = Object.entries(counts).map(([level, count]) => ({
    level, count, percentage: total > 0 ? parseFloat((count / total * 100).toFixed(1)) : 0,
  }));
  res.json({ distribution, total });
});

router.patch("/users/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  const { role } = req.body;
  if (!["student", "counselor", "admin"].includes(role)) {
    res.status(400).json({ error: "Invalid role" }); return;
  }
  const [user] = await db.update(usersTable).set({ role }).where(eq(usersTable.id, id)).returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json({ id: user.id, email: user.email, name: user.name, role: user.role, createdAt: user.createdAt.toISOString() });
});

router.delete("/users/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.json({ success: true, message: "User deleted" });
});

export default router;
