import { useGetAdminStats, useGetStressDistribution, getGetAdminStatsQueryKey, getGetStressDistributionQueryKey } from "@workspace/api-client-react";

import AppLayout from "@/components/layout/app-layout";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Users, BarChart2, AlertCircle, Activity, TrendingUp, ClipboardList } from "lucide-react";

function StatCard({ title, value, sub, icon: Icon, color }: { title: string; value: string | number; sub?: string; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-card border border-card-border rounded-2xl p-5 flex items-start gap-4">
      <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0", color)}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <div className="text-muted-foreground text-xs font-medium mb-1">{title}</div>
        <div className="text-2xl font-bold text-foreground">{value}</div>
        {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

export default function AdminPage() {
  const { data: stats, isLoading } = useGetAdminStats({ query: { queryKey: getGetAdminStatsQueryKey() } });
  const { data: dist } = useGetStressDistribution({ query: { queryKey: getGetStressDistributionQueryKey() } });

  const pieData = dist?.distribution?.map((d) => ({
    name: d.level.charAt(0).toUpperCase() + d.level.slice(1),
    value: d.count,
    pct: d.percentage,
    color: d.level === "high" ? "hsl(var(--destructive))" : d.level === "moderate" ? "hsl(40 80% 55%)" : "hsl(var(--primary))",
  })) ?? [];

  return (
    <AppLayout>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <BarChart2 className="w-6 h-6 text-primary" /> Admin Overview
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">Monitor student mental health across the university</p>
          </div>
          <div className="flex gap-3">
            <Link href="/admin/students">
              <button className="text-sm px-4 py-2 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity">
                View Students
              </button>
            </Link>
            <Link href="/admin/trends">
              <button className="text-sm px-4 py-2 bg-card border border-border text-foreground rounded-xl hover:bg-accent/30 transition-colors">
                Trends
              </button>
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => <div key={i} className="h-28 animate-pulse bg-card border border-card-border rounded-2xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Students" value={stats?.totalStudents ?? 0} sub="Registered users" icon={Users} color="bg-blue-500/10 text-blue-500" />
            <StatCard title="Active This Week" value={stats?.activeThisWeek ?? 0} sub="With recent assessment" icon={Activity} color="bg-primary/10 text-primary" />
            <StatCard title="Assessments Today" value={stats?.assessmentsToday ?? 0} sub="Completed today" icon={ClipboardList} color="bg-purple-500/10 text-purple-500" />
            <StatCard title="High Stress" value={stats?.highStressCount ?? 0} sub="Students at risk" icon={AlertCircle} color="bg-destructive/10 text-destructive" />
            <StatCard title="Moderate Stress" value={stats?.moderateStressCount ?? 0} sub="Needs monitoring" icon={TrendingUp} color="bg-yellow-500/10 text-yellow-600" />
            <StatCard title="Low Stress" value={stats?.lowStressCount ?? 0} sub="Well-managed" icon={Activity} color="bg-green-500/10 text-green-500" />
            <StatCard title="Avg Risk Score" value={`${stats?.avgRiskScore ?? 0}/100`} sub="Population average" icon={BarChart2} color="bg-indigo-500/10 text-indigo-500" />
            <StatCard title="Recent Alerts" value={stats?.recentAlerts ?? 0} sub="High-risk cases" icon={AlertCircle} color="bg-red-500/10 text-red-500" />
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Stress Distribution */}
          <div className="bg-card border border-card-border rounded-2xl p-5">
            <h2 className="font-semibold text-foreground mb-4">Current Stress Distribution</h2>
            {pieData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                      {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
                      formatter={(v: number, n: string, p) => [`${v} students (${(p.payload as { pct: number }).pct}%)`, n]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-6 mt-2">
                  {pieData.map((d) => (
                    <div key={d.name} className="flex items-center gap-2 text-sm">
                      <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: d.color }} />
                      <span className="text-muted-foreground">{d.name} ({d.pct}%)</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No assessment data yet</div>
            )}
          </div>

          {/* At-Risk Alert Panel */}
          <div className="bg-card border border-card-border rounded-2xl p-5">
            <h2 className="font-semibold text-foreground mb-2">System Health</h2>
            <div className="space-y-3 mt-4">
              <div className={cn("rounded-xl p-4 border", (stats?.highStressCount ?? 0) > 0 ? "bg-destructive/10 border-destructive/30" : "bg-primary/10 border-primary/30")}>
                <div className="flex items-center gap-2">
                  <AlertCircle className={cn("w-4 h-4", (stats?.highStressCount ?? 0) > 0 ? "text-destructive" : "text-primary")} />
                  <span className="text-sm font-medium text-foreground">
                    {(stats?.highStressCount ?? 0) > 0
                      ? `${stats?.highStressCount} student(s) showing high stress indicators`
                      : "No high-stress alerts at this time"}
                  </span>
                </div>
              </div>
              <div className="bg-muted/50 rounded-xl p-4 border border-border text-sm text-muted-foreground space-y-2">
                <div className="flex justify-between"><span>Response Rate (7 days)</span><span className="font-medium text-foreground">{stats?.totalStudents ? Math.round((stats.activeThisWeek / stats.totalStudents) * 100) : 0}%</span></div>
                <div className="flex justify-between"><span>Students Assessed Today</span><span className="font-medium text-foreground">{stats?.assessmentsToday ?? 0}</span></div>
                <div className="flex justify-between"><span>Avg Risk Score</span><span className={cn("font-medium", (stats?.avgRiskScore ?? 0) >= 67 ? "text-destructive" : (stats?.avgRiskScore ?? 0) >= 33 ? "text-yellow-600" : "text-primary")}>{stats?.avgRiskScore ?? 0}/100</span></div>
              </div>
              <Link href="/admin/students">
                <button className="w-full text-sm py-2.5 bg-primary text-primary-foreground rounded-xl hover:opacity-90 transition-opacity">
                  View High-Risk Students →
                </button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
