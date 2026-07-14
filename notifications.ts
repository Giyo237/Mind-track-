import { Router } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";

const router = Router();

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const notifs = await db.select().from(notificationsTable)
    .where(eq(notificationsTable.userId, req.userId!))
    .orderBy(desc(notificationsTable.createdAt)).limit(50);
  const unreadCount = notifs.filter((n) => !n.read).length;
  res.json({ notifications: notifs.map(fmt), unreadCount });
});

router.patch("/:id/read", requireAuth, async (req: AuthRequest, res) => {
  const id = parseInt(req.params["id"] as string);
  const [notif] = await db.update(notificationsTable).set({ read: true })
    .where(and(eq(notificationsTable.id, id), eq(notificationsTable.userId, req.userId!)))
    .returning();
  if (!notif) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmt(notif));
});

router.patch("/read-all", requireAuth, async (req: AuthRequest, res) => {
  await db.update(notificationsTable).set({ read: true }).where(eq(notificationsTable.userId, req.userId!));
  res.json({ success: true, message: "All notifications marked as read" });
});

function fmt(n: typeof notificationsTable.$inferSelect) {
  return { id: n.id, userId: n.userId, type: n.type, title: n.title, message: n.message, read: n.read, createdAt: n.createdAt.toISOString() };
}

export default router;
