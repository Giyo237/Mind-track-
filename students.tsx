import { useState } from "react";
import { useListStudents, getListStudentsQueryKey, ListStudentsStressLevel } from "@workspace/api-client-react";
import AppLayout from "@/components/layout/app-layout";
import { Link } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Search, Users, ChevronRight, Filter } from "lucide-react";

export default function AdminStudentsPage() {
  const [search, setSearch] = useState("");
  const [stressFilter, setStressFilter] = useState("");

  const sl = (stressFilter || undefined) as ListStudentsStressLevel | undefined;
  const { data, isLoading } = useListStudents(
    { search: search || undefined, stressLevel: sl, limit: 100 },
    { query: { queryKey: getListStudentsQueryKey({ search: search || undefined, stressLevel: sl, limit: 100 }) } }
  );

  return (
    <AppLayout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" /> Student Management
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">Monitor and review individual student stress profiles</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              data-testid="input-search"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex gap-2">
            {["", "high", "moderate", "low"].map((level) => (
              <button
                key={level}
                onClick={() => setStressFilter(level)}
                data-testid={`btn-filter-${level || "all"}`}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-medium transition-all",
                  stressFilter === level
                    ? level === "high" ? "bg-destructive text-destructive-foreground"
                    : level === "moderate" ? "bg-yellow-500 text-white"
                    : level === "low" ? "bg-primary text-primary-foreground"
                    : "bg-primary text-primary-foreground"
                    : "bg-card border border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {level === "" ? "All" : level.charAt(0).toUpperCase() + level.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="bg-card border border-card-border rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">
              {isLoading ? "Loading..." : `${data?.total ?? 0} student${data?.total !== 1 ? "s" : ""}`}
            </span>
          </div>

          {isLoading ? (
            <div className="p-5 space-y-3">
              {[...Array(8)].map((_, i) => <div key={i} className="h-14 animate-pulse bg-muted rounded-xl" />)}
            </div>
          ) : data?.students?.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground">
              <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p>No students found matching your filters.</p>
            </div>
          ) : (
            <>
              {/* Header Row */}
              <div className="grid grid-cols-12 px-5 py-2 text-xs font-medium text-muted-foreground border-b border-border bg-muted/30">
                <div className="col-span-4">Student</div>
                <div className="col-span-2">Faculty</div>
                <div className="col-span-2 text-center">Stress Level</div>
                <div className="col-span-2 text-center">Risk Score</div>
                <div className="col-span-1 text-center">Assessments</div>
                <div className="col-span-1" />
              </div>
              <div className="divide-y divide-border">
                {data?.students?.map((s) => (
                  <Link key={s.id} href={`/admin/students/${s.id}`}>
                    <div className="grid grid-cols-12 items-center px-5 py-3.5 hover:bg-accent/30 transition-colors cursor-pointer" data-testid={`row-student-${s.id}`}>
                      <div className="col-span-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                            <span className="text-xs font-bold text-primary">{s.name[0]?.toUpperCase()}</span>
                          </div>
                          <div>
                            <div className="text-sm font-medium text-foreground">{s.name}</div>
                            <div className="text-xs text-muted-foreground truncate max-w-[160px]">{s.email}</div>
                          </div>
                        </div>
                      </div>
                      <div className="col-span-2 text-sm text-muted-foreground">{s.faculty ?? "—"}</div>
                      <div className="col-span-2 text-center">
                        {s.latestStressLevel ? (
                          <span className={cn("text-xs px-2.5 py-1 rounded-full font-medium capitalize",
                            s.latestStressLevel === "high" ? "bg-destructive/15 text-destructive" :
                            s.latestStressLevel === "moderate" ? "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400" :
                            "bg-primary/15 text-primary"
                          )}>
                            {s.latestStressLevel}
                          </span>
                        ) : <span className="text-xs text-muted-foreground">—</span>}
                      </div>
                      <div className="col-span-2 text-center">
                        <span className={cn("text-sm font-medium tabular-nums",
                          s.latestRiskScore != null && s.latestRiskScore >= 67 ? "text-destructive" :
                          s.latestRiskScore != null && s.latestRiskScore >= 33 ? "text-yellow-600 dark:text-yellow-400" :
                          "text-primary"
                        )}>
                          {s.latestRiskScore != null ? `${s.latestRiskScore.toFixed(0)}/100` : "—"}
                        </span>
                      </div>
                      <div className="col-span-1 text-center text-sm text-muted-foreground">{s.assessmentCount}</div>
                      <div className="col-span-1 flex justify-end">
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
