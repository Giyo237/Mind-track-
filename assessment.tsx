import { useState } from "react";
import { useLocation } from "wouter";
import { useSubmitAssessment, getGetDashboardSummaryQueryKey, getGetLatestPredictionQueryKey, getGetPredictionHistoryQueryKey, getListAssessmentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AppLayout from "@/components/layout/app-layout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Brain } from "lucide-react";

interface Question {
  key: string;
  label: string;
  description: string;
  lowLabel: string;
  highLabel: string;
}

const QUESTIONS: Question[] = [
  { key: "academicPressure", label: "Academic Pressure", description: "How much pressure do you feel from your coursework, assignments, and academic expectations?", lowLabel: "Very manageable", highLabel: "Overwhelming" },
  { key: "financialStress", label: "Financial Stress", description: "How stressed are you about finances — tuition, living costs, or financial security?", lowLabel: "No stress", highLabel: "Severe stress" },
  { key: "familyIssues", label: "Family Issues", description: "How much are family-related challenges or relationships affecting your well-being?", lowLabel: "No impact", highLabel: "Major impact" },
  { key: "socialRelationships", label: "Social Relationships", description: "How well-supported do you feel by your social connections — friends, peers, and community?", lowLabel: "Very supported", highLabel: "Very isolated" },
  { key: "sleepQuality", label: "Sleep Quality", description: "How would you rate your recent sleep quality and patterns?", lowLabel: "Excellent sleep", highLabel: "Very poor sleep" },
  { key: "physicalActivity", label: "Physical Activity", description: "How regularly do you engage in physical exercise or movement?", lowLabel: "Very active", highLabel: "No activity" },
  { key: "anxietySymptoms", label: "Anxiety Symptoms", description: "How often do you experience worry, nervousness, or anxious feelings?", lowLabel: "Rarely", highLabel: "Constantly" },
  { key: "depressionSymptoms", label: "Depression Symptoms", description: "How often do you feel low mood, hopelessness, or loss of interest in activities?", lowLabel: "Not at all", highLabel: "Very often" },
  { key: "internetUsage", label: "Internet / Screen Usage", description: "How much time do you spend on internet or social media, and does it affect your focus or sleep?", lowLabel: "Healthy balance", highLabel: "Excessive use" },
  { key: "examinationPressure", label: "Examination Pressure", description: "How anxious do you feel about upcoming exams, tests, or academic evaluations?", lowLabel: "Minimal anxiety", highLabel: "Extreme anxiety" },
];

type Scores = Record<string, number>;

function RatingButton({ value, selected, onClick }: { value: number; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={`rating-${value}`}
      className={cn(
        "w-12 h-12 rounded-xl font-bold text-lg transition-all duration-150 border-2",
        selected
          ? "bg-primary text-primary-foreground border-primary scale-105 shadow-lg"
          : "bg-card text-foreground border-border hover:border-primary/50 hover:bg-primary/5"
      )}
    >
      {value}
    </button>
  );
}

export default function AssessmentPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const mutation = useSubmitAssessment();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [scores, setScores] = useState<Scores>({});
  const [notes, setNotes] = useState("");

  const current = QUESTIONS[currentIndex];
  const selected = scores[current.key];
  const progress = ((currentIndex) / QUESTIONS.length) * 100;
  const isLast = currentIndex === QUESTIONS.length - 1;

  function setScore(key: string, value: number) {
    setScores((prev) => ({ ...prev, [key]: value }));
  }

  function handleNext() {
    if (!selected) {
      toast({ variant: "destructive", title: "Please select a rating", description: "Choose a value from 1 to 5 to continue." });
      return;
    }
    if (isLast) handleSubmit();
    else setCurrentIndex((i) => i + 1);
  }

  async function handleSubmit() {
    for (const q of QUESTIONS) {
      if (!scores[q.key]) {
        toast({ variant: "destructive", title: "Incomplete", description: `Please answer: ${q.label}` });
        const idx = QUESTIONS.findIndex((x) => x.key === q.key);
        setCurrentIndex(idx);
        return;
      }
    }
    const data = {
      academicPressure: scores.academicPressure, financialStress: scores.financialStress,
      familyIssues: scores.familyIssues, socialRelationships: scores.socialRelationships,
      sleepQuality: scores.sleepQuality, physicalActivity: scores.physicalActivity,
      anxietySymptoms: scores.anxietySymptoms, depressionSymptoms: scores.depressionSymptoms,
      internetUsage: scores.internetUsage, examinationPressure: scores.examinationPressure,
      notes: notes || undefined,
    };
    mutation.mutate({ data }, {
      onSuccess: (res) => {
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetLatestPredictionQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPredictionHistoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListAssessmentsQueryKey() });
        setLocation(`/results/${res.assessment.id}`);
      },
      onError: () => {
        toast({ variant: "destructive", title: "Submission failed", description: "Please try again." });
      },
    });
  }

  return (
    <AppLayout>
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Brain className="w-5 h-5 text-primary" />
            <h1 className="text-xl font-bold text-foreground">Stress Assessment</h1>
          </div>
          <p className="text-muted-foreground text-sm">Answer honestly — your responses are private and help the AI accurately predict your stress level.</p>
        </div>

        {/* Progress */}
        <div>
          <div className="flex justify-between text-xs text-muted-foreground mb-2">
            <span>Question {currentIndex + 1} of {QUESTIONS.length}</span>
            <span>{Math.round(progress)}% complete</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Question Steps */}
        <div className="flex gap-1">
          {QUESTIONS.map((_, i) => (
            <button
              key={i}
              onClick={() => { if (i < currentIndex || scores[QUESTIONS[i].key]) setCurrentIndex(i); }}
              className={cn(
                "h-1.5 rounded-full flex-1 transition-all",
                i === currentIndex ? "bg-primary" :
                scores[QUESTIONS[i].key] ? "bg-primary/50" :
                "bg-muted"
              )}
            />
          ))}
        </div>

        {/* Question Card */}
        <div className="bg-card border border-card-border rounded-2xl p-6 space-y-6">
          <div>
            <div className="text-xs font-medium text-primary uppercase tracking-wide mb-2">{current.label}</div>
            <h2 className="text-lg font-semibold text-foreground">{current.description}</h2>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between gap-2">
              {[1, 2, 3, 4, 5].map((v) => (
                <RatingButton key={v} value={v} selected={selected === v} onClick={() => setScore(current.key, v)} />
              ))}
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>1 – {current.lowLabel}</span>
              <span>5 – {current.highLabel}</span>
            </div>
          </div>

          {/* Color indicators */}
          {selected && (
            <div className={cn(
              "rounded-xl p-3 text-sm",
              selected <= 2 ? "bg-primary/10 text-primary" :
              selected === 3 ? "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400" :
              "bg-destructive/10 text-destructive"
            )}>
              {selected <= 2 ? "This is a low-stress indicator." :
               selected === 3 ? "This indicates moderate stress in this area." :
               "This indicates elevated stress — take note."}
            </div>
          )}
        </div>

        {/* Notes (last question) */}
        {isLast && (
          <div className="bg-card border border-card-border rounded-2xl p-5">
            <label className="block text-sm font-medium text-foreground mb-2">
              Additional notes <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional context about how you're feeling..."
              rows={3}
              data-testid="textarea-notes"
              className="w-full bg-background border border-input rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-3">
          {currentIndex > 0 && (
            <Button variant="outline" onClick={() => setCurrentIndex((i) => i - 1)} data-testid="btn-previous">
              <ChevronLeft className="w-4 h-4 mr-1" /> Previous
            </Button>
          )}
          <Button
            onClick={handleNext}
            disabled={mutation.isPending}
            data-testid="btn-next"
            className="flex-1"
          >
            {mutation.isPending ? "Analyzing..." : isLast ? "Get My Results" : (
              <><ChevronRight className="w-4 h-4 mr-1" /> Next</>
            )}
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
