import { Router } from "express";
import { db, predictionsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";

const router = Router();

type StressLevel = "low" | "moderate" | "high";

interface Recommendation {
  id: number;
  category: string;
  title: string;
  description: string;
  priority: number;
  actionUrl: string | null;
}

const ALL_RECOMMENDATIONS: Record<StressLevel, Recommendation[]> = {
  low: [
    { id: 1, category: "study", title: "Maintain Your Study Routine", description: "Your stress is well-managed. Keep your current study schedule balanced with regular breaks using the Pomodoro technique.", priority: 1, actionUrl: null },
    { id: 2, category: "sleep", title: "Protect Your Sleep Quality", description: "Maintain 7-9 hours of sleep nightly. Consistent bedtimes reinforce your circadian rhythm.", priority: 2, actionUrl: null },
    { id: 3, category: "exercise", title: "Stay Physically Active", description: "30 minutes of moderate exercise 3-4 times a week maintains mental well-being and cognitive performance.", priority: 3, actionUrl: null },
    { id: 4, category: "social", title: "Nurture Social Connections", description: "Spend quality time with friends and family. Strong social bonds are a key protective factor against stress.", priority: 4, actionUrl: null },
    { id: 5, category: "relaxation", title: "Practice Mindfulness Daily", description: "Even 5-10 minutes of mindfulness or deep breathing daily builds resilience for stressful periods.", priority: 5, actionUrl: null },
  ],
  moderate: [
    { id: 6, category: "study", title: "Break Tasks Into Smaller Steps", description: "Feeling overwhelmed? Decompose large assignments into 25-minute focused blocks. Celebrate each completion.", priority: 1, actionUrl: null },
    { id: 7, category: "sleep", title: "Improve Sleep Hygiene", description: "Avoid screens 1 hour before bed. Create a calming pre-sleep ritual — reading, light stretching, or a warm shower.", priority: 2, actionUrl: null },
    { id: 8, category: "relaxation", title: "Try Progressive Muscle Relaxation", description: "Spend 10-15 minutes tensing and releasing muscle groups from feet to face. Reduces physical tension from stress.", priority: 3, actionUrl: null },
    { id: 9, category: "exercise", title: "Increase Physical Activity", description: "Exercise is one of the most effective stress reducers. Aim for at least 150 minutes per week of moderate activity.", priority: 4, actionUrl: null },
    { id: 10, category: "counseling", title: "Speak With a Peer Counselor", description: "Talking to someone can provide new perspectives. Peer counselors understand the unique pressures of university life.", priority: 5, actionUrl: null },
    { id: 11, category: "social", title: "Limit Social Media Use", description: "Reduce passive social media scrolling. Replace it with active social interactions that replenish rather than drain.", priority: 6, actionUrl: null },
  ],
  high: [
    { id: 12, category: "counseling", title: "Connect With a Professional Counselor", description: "Your stress level is high and professional support can make a significant difference. Book an appointment with the university counseling center today.", priority: 1, actionUrl: null },
    { id: 13, category: "relaxation", title: "Crisis Breathing Technique", description: "When overwhelmed: inhale for 4 counts, hold for 4, exhale for 6. Repeat 5 times. This activates your parasympathetic nervous system.", priority: 2, actionUrl: null },
    { id: 14, category: "sleep", title: "Prioritize Sleep as Non-Negotiable", description: "Sleep deprivation amplifies stress. Treat 7-8 hours as a commitment, not a luxury. Sleep is when your brain clears stress hormones.", priority: 3, actionUrl: null },
    { id: 15, category: "study", title: "Talk to Your Academic Advisor", description: "If academic pressure is overwhelming, discuss your options: extensions, reduced load, or academic accommodations exist for students in distress.", priority: 4, actionUrl: null },
    { id: 16, category: "exercise", title: "Go Outside Daily", description: "Even a 15-minute walk outdoors reduces cortisol. Natural light and gentle movement are powerful, immediate stress reducers.", priority: 5, actionUrl: null },
    { id: 17, category: "nutrition", title: "Maintain Regular Eating Habits", description: "High stress disrupts appetite. Eat regular meals even when you're not hungry — blood sugar stability directly impacts mood and anxiety.", priority: 6, actionUrl: null },
    { id: 18, category: "social", title: "Reach Out to Someone You Trust", description: "Isolation worsens high stress. Call or text a friend, family member, or counselor — connection is protective.", priority: 7, actionUrl: null },
  ],
};

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const [latest] = await db.select().from(predictionsTable)
    .where(eq(predictionsTable.userId, req.userId!))
    .orderBy(desc(predictionsTable.createdAt)).limit(1);

  const level: StressLevel = (latest?.stressLevel as StressLevel) ?? "moderate";
  res.json({ stressLevel: level, recommendations: ALL_RECOMMENDATIONS[level] });
});

export default router;
