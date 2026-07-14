import { Router } from "express";
import { db, resourcesTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/", requireAuth, async (_req, res) => {
  const resources = await db.select().from(resourcesTable);
  res.json({
    resources: resources.map((r) => ({
      id: r.id, type: r.type, title: r.title, description: r.description,
      phone: r.phone, url: r.url, available24h: r.available24h,
    })),
  });
});

export default router;
