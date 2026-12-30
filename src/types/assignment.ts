import { AssessmentAttempt } from '../utils/assessmentReport';
import { QuizTopic } from '../data/quizBankData';

export interface StudentProfile {
  fullName: string;
  studentId: string;
  courseSection: string;
  studentEmail: string;
  instructorName: string;
  assignmentTitle: string;
  startedAt: string;
}

export interface DrillHistoryEntry {
  questionId: string;
  isCorrect: boolean;
  points: number;
}

export interface DrillProgress {
  completed: boolean;
  questionsAnswered: number;
  totalQuestions: number;
  correctCount: number;
  points: number;
  bestStreak: number;
  accuracyPct: number;
  history: DrillHistoryEntry[];
  updatedAt: string | null;
}

export interface CampaignQuarterEntry {
  quarter: string;
  profitEarned: number;
  optimalProfit: number;
  efficiency: number;
  quizCorrect: boolean;
  points: number;
}

export interface CampaignProgress {
  completed: boolean;
  quartersCompleted: number;
  totalQuarters: number;
  score: number;
  maxScore: number;
  efficiencyPct: number;
  history: CampaignQuarterEntry[];
  updatedAt: string | null;
}

export interface QuizTopicSummary {
  topic: QuizTopic;
  label: string;
  total: number;
  answered: number;
  correct: number;
  pct: number;
}

export interface QuizBankProgress {
  completed: boolean;
  answeredCount: number;
  totalQuestions: number;
  correctCount: number;
  accuracyPct: number;
  topicBreakdown: QuizTopicSummary[];
  updatedAt: string | null;
}

export interface AssessmentProgress {
  examCompleted: boolean;
  examQuestionsAnswered: number;
  examTotalQuestions: number;
  examPerfectCount: number;
  examItemAccuracyPct: number;
  examDetIdRatePct: number;
  practiceCompleted: number;
  practicePerfect: number;
  bestStreak: number;
  examAttempts: AssessmentAttempt[];
  allAttempts: AssessmentAttempt[];
  updatedAt: string | null;
}

export interface AssignmentState {
  profile: StudentProfile;
  drill: DrillProgress;
  campaign: CampaignProgress;
  quizBank: QuizBankProgress;
  assessment: AssessmentProgress;
}

export interface ComponentGradeRow {
  id: 'drill' | 'campaign' | 'quizBank' | 'assessment';
  partLabel: string;
  title: string;
  status: 'Completed' | 'In Progress' | 'Not Started';
  rawScoreText: string;
  accuracyPct: number;
  weightPoints: number;
  earnedPoints: number;
  updatedAt: string | null;
}

export interface ScoreSheetSummary {
  generatedAt: string;
  verificationCode: string;
  profile: StudentProfile;
  isProfileComplete: boolean;
  components: ComponentGradeRow[];
  totalEarnedPoints: number;
  totalPossiblePoints: number;
  compositePct: number;
  completedModulesCount: number;
  totalModulesCount: number;
  letterStanding: string;
}

export type PrintLayoutPreset = 'complete' | 'executive' | 'compact';
export type PrintColorMode = 'color' | 'monochrome';
export type PrintPaperSize = 'letter-portrait' | 'letter-landscape' | 'a4-portrait';

export interface PrintPdfOptions {
  layout: PrintLayoutPreset;
  colorMode: PrintColorMode;
  paperSize: PrintPaperSize;
  includeEvidenceTables: boolean;
  includeAttemptLog: boolean;
  includeIntegrityBlock: boolean;
  showPagePreviewFrame: boolean;
}

