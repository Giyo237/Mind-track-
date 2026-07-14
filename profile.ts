import { Router } from "express";
import { db, profilesTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";

const router = Router();

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.userId, req.userId!));
  if (!profile) { res.status(404).json({ error: "Profile not found" }); return; }
  res.json({
    id: profile.id, userId: profile.userId, name: profile.name, age: profile.age,
    gender: profile.gender, faculty: profile.faculty, department: profile.department,
    level: profile.level, phone: profile.phone, bio: profile.bio, avatarUrl: profile.avatarUrl,
  });
});

router.put("/", requireAuth, async (req: AuthRequest, res) => {
  const { name, age, gender, faculty, department, level, phone, bio } = req.body;
  const updateData: Record<string, unknown> = {};
  if (name !== undefined) updateData.name = name;
  if (age !== undefined) updateData.age = age;
  if (gender !== undefined) updateData.gender = gender;
  if (faculty !== undefined) updateData.faculty = faculty;
  if (department !== undefined) updateData.department = department;
  if (level !== undefined) updateData.level = level;
  if (phone !== undefined) updateData.phone = phone;
  if (bio !== undefined) updateData.bio = bio;

  if (name) {
    await db.update(usersTable).set({ name }).where(eq(usersTable.id, req.userId!));
  }

  const [existing] = await db.select().from(profilesTable).where(eq(profilesTable.userId, req.userId!));
  let profile;
  if (existing) {
    [profile] = await db.update(profilesTable).set(updateData).where(eq(profilesTable.userId, req.userId!)).returning();
  } else {
    [profile] = await db.insert(profilesTable).values({ userId: req.userId!, name: name ?? "", ...updateData }).returning();
  }
  res.json({
    id: profile.id, userId: profile.userId, name: profile.name, age: profile.age,
    gender: profile.gender, faculty: profile.faculty, department: profile.department,
    level: profile.level, phone: profile.phone, bio: profile.bio, avatarUrl: profile.avatarUrl,
  });
});

export default router;
