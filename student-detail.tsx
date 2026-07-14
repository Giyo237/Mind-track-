import { useGetStudentDetail, getGetStudentDetailQueryKey } from "@workspace/api-client-react";
import AppLayout from "@/components/layout/app-layout";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { ArrowLeft, User, BookOpen, ExternalLink } from "lucide-react";

export default function AdminStudentDetailPage({ id }: { id: number }) {
  const { data, isLoading } = useGetStudentDetail(id, { query: { queryKey: getGetStudentDetailQueryKey(id) } });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="p-6 max-w-4xl mx-auto space-y-4">
          {[...Array(3)].map((_, i) => <div key={i} className="h-40 animate-pulse bg-card border border-card-border rounded-2xl" />)}
        </div>
      </AppLayout>
    );
  }

  if (!data) {
    return (
      <AppLayout>
        <div className="p-6 text-center text-muted-foreground">Student not found.</div>
      </AppLayout>
    );
  }

  const { user, profile, assessments, predictions } = (data as unknown) as {
    user: { id: number; email: string; name: string; role: string; createdAt: string };
    profile: { faculty?: string | null; department?: string | null; level?: string | null; age?: number | null; gender?: string | null } | null;
    assessments: Array<{ id: number; createdAt: string; [k: string]: unknown }>;
    predictions: Array<{ id: number; assessmentId: number; stressLevel: string; riskScore: number; confidenceScore: number; createdAt: string; modelScores?: Array<{ model: string; stressLevel: string; confidence: number }> }>;
  };

  const latest = predictions[0];
  const trendData = [...predictions].reverse().map((p) => ({
    date: p.createdAt.slice(0, 10),
    riskScore: p.riskScore,
  }));

  const predMap = new Map(predictions.map((p) => [p.assessmentId, p]));

  return (
    <AppLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/admin/students">
            <Button variant="ghost" size="sm" className="gap-1"><ArrowLeft className="w-4 h-4" /> Students</Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-foreground">{user.name}</h1>
            <p className="text-xs text-muted-foreground">{user.email} &bull; Joined {new Date(user.createdAt).toLocaleDateString()}</p>
          </div>
        </div>

        {/* Profile Summary */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Faculty", value: profile?.faculty ?? "—" },
            { label: "Department", value: profile?.department ?? "—" },
            { label: "Level", value: profile?.level ?? "—" },
            { label: "Gender", value: profile?.gender ?? "—" },
          ].map(({ label, value }) => (
            <div key={label} className="bg-card border border-card-border rounded-xl p-4">
              <div className="text-xs text-muted-foreground mb-1">{label}</div>
              <div className="text-sm font-medium text-foreground capitalize">{value}</div>
            </div>
          ))}
        </div>

        {/* Current Status */}
        {latest && (
          <div className={cn("rounded-2xl border p-5", latest.stressLevel === "high" ? "bg-destructive/10 border-destructive/30" : latest.stressLevel === "moderate" ? "bg-yellow-500/10 border-yellow-500/30" : "bg-primary/10 border-primary/30")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-muted-foreground mb-1">Current Stress Level</div>
                <div className={cn("text-2xl font-bold capitalize", latest.stressLevel === "high" ? "text-destructive" : latest.stressLevel === "moderate" ? "text-yellow-600 dark:text-yellow-400" : "text-primary")}>
                  {latest.stressLevel}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-muted-foreground mb-1">Risk Score</div>
                <div className="text-2xl font-bold text-foreground tabular-nums">{latest.riskScore.toFixed(1)}<span className="text-sm font-normal text-muted-foreground">/100</span></div>
              </div>
              <div className="text-right">
                <div className="text-xs text-muted-foreground mb-1">Confidence</div>
                <div className="text-2xl font-bold text-foreground tabular-nums">{(latest.confidenceScore * 100).toFixed(0)}<span className="text-sm font-normal text-muted-foreground">%</span></div>
              </div>
              <div className="text-right">
                <div className="text-xs text-muted-foreground mb-1">Total Assessments</div>
                <div className="text-2xl font-bold text-foreground tabular-nums">{assessments.length}</div>
              </div>
            </div>
          </div>
        )}

        {/* Trend Chart */}
        {trendData.length > 0 && (
          <div className="bg-card border border-card-border rounded-2xl p-5">
            <h2 className="font-semibold text-foreground mb-4">Stress Trend</h2>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={trendData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(d) => d.slice(5)} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
                  formatter={(v: number) => [`${v.toFixed(1)}`, "Risk Score"]}
                />
                <Line type="monotone" dataKey="riskScore" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Assessment History */}
        <div className="bg-card border border-card-border rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-border">
            <h2 className="font-semibold text-foreground">Assessment History</h2>
          </div>
          {assessments.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">No assessments yet.</div>
          ) : (
            <div className="divide-y divide-border">
              {assessments.map((a) => {
                const pred = predMap.get(a.id);
                return (
                  <div key={a.id} className="flex items-center justify-between px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className={cn("w-2 h-2 rounded-full", pred?.stressLevel === "high" ? "bg-destructive" : pred?.stressLevel === "moderate" ? "bg-yellow-500" : "bg-primary")} />
                      <div>
                        <div className="text-sm font-medium text-foreground">{new Date(a.createdAt).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</div>
                        <div className="text-xs text-muted-foreground">{new Date(a.createdAt).toLocaleTimeString()}</div>
                      </div>
                    </div>
                    {pred && (
                      <div className="flex items-center gap-3">
                        <span className={cn("text-xs px-2.5 py-1 rounded-full font-medium capitalize", pred.stressLevel === "high" ? "bg-destructive/15 text-destructive" : pred.stressLevel === "moderate" ? "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400" : "bg-primary/15 text-primary")}>
                          {pred.stressLevel}
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">{pred.riskScore.toFixed(0)}/100</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
