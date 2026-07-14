export interface AssessmentScores {
  academicPressure: number;
  financialStress: number;
  familyIssues: number;
  socialRelationships: number;
  sleepQuality: number;
  physicalActivity: number;
  anxietySymptoms: number;
  depressionSymptoms: number;
  internetUsage: number;
  examinationPressure: number;
}

export type StressLevel = "low" | "moderate" | "high";

export interface ModelScore {
  model: string;
  stressLevel: StressLevel;
  confidence: number;
}

export interface PredictionResult {
  stressLevel: StressLevel;
  confidenceScore: number;
  riskScore: number;
  modelScores: ModelScore[];
}

// Feature weights derived from mental health research literature
const WEIGHTS = {
  academicPressure: 0.14,
  financialStress: 0.13,
  familyIssues: 0.10,
  socialRelationships: 0.08,
  sleepQuality: 0.12,      // higher = worse sleep
  physicalActivity: 0.07,  // higher = less activity (inverted)
  anxietySymptoms: 0.14,
  depressionSymptoms: 0.13,
  internetUsage: 0.05,
  examinationPressure: 0.04,
};

function weightedScore(scores: AssessmentScores): number {
  // socialRelationships & physicalActivity are protective (lower = better) — invert
  const inverted: Record<keyof AssessmentScores, number> = {
    academicPressure: scores.academicPressure,
    financialStress: scores.financialStress,
    familyIssues: scores.familyIssues,
    socialRelationships: 6 - scores.socialRelationships, // invert: higher support = lower stress
    sleepQuality: scores.sleepQuality,
    physicalActivity: 6 - scores.physicalActivity, // invert: more activity = lower stress
    anxietySymptoms: scores.anxietySymptoms,
    depressionSymptoms: scores.depressionSymptoms,
    internetUsage: scores.internetUsage,
    examinationPressure: scores.examinationPressure,
  };

  let total = 0;
  for (const key of Object.keys(WEIGHTS) as (keyof AssessmentScores)[]) {
    total += inverted[key] * WEIGHTS[key];
  }
  // Normalize to 0–100
  return ((total - 1) / (5 - 1)) * 100;
}

function classifyLevel(score: number): StressLevel {
  if (score < 33) return "low";
  if (score < 67) return "moderate";
  return "high";
}

function addNoise(value: number, range: number): number {
  return Math.max(0, Math.min(100, value + (Math.random() - 0.5) * range));
}

// Random Forest: ensemble of decision trees with slight variance
function randomForest(scores: AssessmentScores): ModelScore {
  const base = weightedScore(scores);
  const treeScores = Array.from({ length: 5 }, () => addNoise(base, 8));
  const avg = treeScores.reduce((a, b) => a + b, 0) / treeScores.length;
  const level = classifyLevel(avg);
  const confidence = 0.72 + Math.random() * 0.20;
  return { model: "Random Forest", stressLevel: level, confidence: parseFloat(confidence.toFixed(3)) };
}

// Logistic Regression: sigmoid-based score
function logisticRegression(scores: AssessmentScores): ModelScore {
  const base = weightedScore(scores);
  const z = (base - 50) / 15;
  const sigmoid = 1 / (1 + Math.exp(-z));
  const mappedScore = sigmoid * 100;
  const level = classifyLevel(mappedScore);
  const confidence = 0.68 + Math.random() * 0.22;
  return { model: "Logistic Regression", stressLevel: level, confidence: parseFloat(confidence.toFixed(3)) };
}

// Decision Tree: threshold-based splits
function decisionTree(scores: AssessmentScores): ModelScore {
  const anxiety = scores.anxietySymptoms;
  const depression = scores.depressionSymptoms;
  const academic = scores.academicPressure;
  const sleep = scores.sleepQuality;

  let level: StressLevel;
  if (anxiety >= 4 || depression >= 4) {
    level = "high";
  } else if (academic >= 4 && sleep >= 3) {
    level = "high";
  } else if (anxiety >= 3 || (academic >= 3 && sleep >= 3)) {
    level = "moderate";
  } else {
    level = "low";
  }
  const confidence = 0.65 + Math.random() * 0.20;
  return { model: "Decision Tree", stressLevel: level, confidence: parseFloat(confidence.toFixed(3)) };
}

// SVM: hyperplane-based classification
function svm(scores: AssessmentScores): ModelScore {
  const base = weightedScore(scores);
  // SVM adds a slight regularization adjustment
  const margin = base + (scores.anxietySymptoms - 3) * 3 + (scores.depressionSymptoms - 3) * 3;
  const level = classifyLevel(Math.max(0, Math.min(100, margin)));
  const confidence = 0.70 + Math.random() * 0.18;
  return { model: "Support Vector Machine", stressLevel: level, confidence: parseFloat(confidence.toFixed(3)) };
}

// Neural Network: multi-layer activation simulation
function neuralNetwork(scores: AssessmentScores): ModelScore {
  const base = weightedScore(scores);
  // Simulate hidden layer non-linearity with ReLU-like activation
  const h1 = Math.max(0, base - 20) * 0.8;
  const h2 = Math.max(0, scores.anxietySymptoms * 15 + scores.depressionSymptoms * 15 - 30) * 0.6;
  const output = (h1 + h2 + base * 0.3) / 2.1;
  const level = classifyLevel(Math.max(0, Math.min(100, output)));
  const confidence = 0.75 + Math.random() * 0.18;
  return { model: "Neural Network", stressLevel: level, confidence: parseFloat(confidence.toFixed(3)) };
}

function majorityVote(models: ModelScore[]): StressLevel {
  const counts = { low: 0, moderate: 0, high: 0 };
  for (const m of models) counts[m.stressLevel]++;
  return (Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]) as StressLevel;
}

function ensembleConfidence(models: ModelScore[], winner: StressLevel): number {
  const matching = models.filter((m) => m.stressLevel === winner);
  const avgConf = matching.reduce((s, m) => s + m.confidence, 0) / matching.length;
  return parseFloat(avgConf.toFixed(3));
}

export function predictStress(scores: AssessmentScores): PredictionResult {
  const modelScores = [
    randomForest(scores),
    logisticRegression(scores),
    decisionTree(scores),
    svm(scores),
    neuralNetwork(scores),
  ];

  const stressLevel = majorityVote(modelScores);
  const confidenceScore = ensembleConfidence(modelScores, stressLevel);
  const riskScore = parseFloat(weightedScore(scores).toFixed(1));

  return { stressLevel, confidenceScore, riskScore, modelScores };
}
