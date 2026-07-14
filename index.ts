import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import profileRouter from "./profile";
import assessmentsRouter from "./assessments";
import predictionsRouter from "./predictions";
import recommendationsRouter from "./recommendations";
import dashboardRouter from "./dashboard";
import notificationsRouter from "./notifications";
import resourcesRouter from "./resources";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/profile", profileRouter);
router.use("/assessments", assessmentsRouter);
router.use("/predictions", predictionsRouter);
router.use("/recommendations", recommendationsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/notifications", notificationsRouter);
router.use("/resources", resourcesRouter);
router.use("/admin", adminRouter);

export default router;
