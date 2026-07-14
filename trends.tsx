import { useState } from "react";
import { useGetAdminTrends, getGetAdminTrendsQueryKey } from "@workspace/api-client-react";

import AppLayout from "@/components/layout/app-layout";
import { cn } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, AreaChart, Area } from "recharts";
import { TrendingUp } from "lucide-react";

export default function AdminTrendsPage() {
  const [period, setPeriod] = useState<"week" | "month" | "year">("month");
  const { data, isLoading } = useGetAdminTrends(
    { period },
    { query: { queryKey: getGetAdminTrendsQueryKey({ period }) } }
  );

  const chartData = data?.points?.map((p) => ({
    date: p.date.slice(5),
    High: p.highCount,
    Moderate: p.moderateCount,
    Low: p.lowCount,
    avgRisk: p.avgRiskScore,
  })) ?? [];

  return (
    <AppLayout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-primary" /> Population Trends
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">Stress distribution trends across all students</p>
          </div>
          <div className="flex bg-muted rounded-xl p-1 gap-1">
            {(["week", "month", "year"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                data-testid={`btn-period-${p}`}
                className={cn("px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize",
                  period === p ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {p === "week" ? "7 days" : p === "month" ? "30 days" : "1 year"}
              </button>
            ))}
          </div>
        </div>

        {/* Stress Count Chart */}
        <div className="bg-card border border-card-border rounded-2xl p-5">
          <h2 className="font-semibold text-foreground mb-1">Daily Stress Distribution</h2>
          <p className="text-xs text-muted-foreground mb-4">Number of assessments per stress level per day</p>
          {isLoading ? (
            <div className="h-64 animate-pulse bg-muted rounded-xl" />
          ) : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Low" stackId="a" fill="hsl(var(--primary))" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Moderate" stackId="a" fill="hsl(40 80% 55%)" />
                <Bar dataKey="High" stackId="a" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">No data for this period</div>
          )}
        </div>

        {/* Average Risk Score Trend */}
        <div className="bg-card border border-card-border rounded-2xl p-5">
          <h2 className="font-semibold text-foreground mb-1">Average Risk Score Trend</h2>
          <p className="text-xs text-muted-foreground mb-4">Population-wide average risk score per day (0–100)</p>
          {isLoading ? (
            <div className="h-52 animate-pulse bg-muted rounded-xl" />
          ) : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
                  formatter={(v: number) => [`${v.toFixed(1)}`, "Avg Risk"]}
                />
                <Area type="monotone" dataKey="avgRisk" stroke="hsl(var(--primary))" fill="url(#riskGrad)" strokeWidth={2} dot={{ r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data for this period</div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
