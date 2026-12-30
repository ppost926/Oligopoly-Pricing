import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AssessmentProgress,
  AssignmentState,
  CampaignProgress,
  DrillProgress,
  QuizBankProgress,
  ScoreSheetSummary,
  StudentProfile,
} from '../types/assignment';
import { DRILL_QUESTIONS, SCENARIOS } from '../data/scenariosData';
import { ECONOMICS_QUIZ_BANK, QUIZ_TOPIC_LABELS, QuizTopic } from '../data/quizBankData';
import { buildScoreSheetSummary } from '../utils/scoreSheetExport';

const ASSIGNMENT_STORAGE_KEY = 'equilibrium_canvas_assignment_v1';

function readUrlDefaults(): Partial<StudentProfile> {
  if (typeof window === 'undefined') return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const course = params.get('course')?.trim();
    const section = params.get('section')?.trim();
    const assignment = params.get('assignment')?.trim();
    const instructor = params.get('instructor')?.trim();

    const courseSection =
      course && section
        ? `${course} · Section ${section}`
        : course || (section ? `Principles of Microeconomics · Section ${section}` : undefined);

    return {
      ...(courseSection ? { courseSection } : {}),
      ...(assignment ? { assignmentTitle: assignment } : {}),
      ...(instructor ? { instructorName: instructor } : {}),
    };
  } catch {
    return {};
  }
}

function createInitialState(): AssignmentState {
  const urlDefaults = readUrlDefaults();
  const initialTopicBreakdown = (Object.keys(QUIZ_TOPIC_LABELS) as QuizTopic[]).map((topic) => {
    const total = ECONOMICS_QUIZ_BANK.filter((q) => q.topic === topic).length;
    return {
      topic,
      label: QUIZ_TOPIC_LABELS[topic],
      total,
      answered: 0,
      correct: 0,
      pct: 0,
    };
  });

  return {
    profile: {
      fullName: '',
      studentId: '',
      courseSection: urlDefaults.courseSection || 'ECO 2023 · Principles of Microeconomics',
      studentEmail: '',
      instructorName: urlDefaults.instructorName || 'Course Instructor',
      assignmentTitle:
        urlDefaults.assignmentTitle ||
        'Lab Assignment: Firm Supply Determinants & Equilibrium',
      startedAt: new Date().toISOString(),
    },
    drill: {
      completed: false,
      questionsAnswered: 0,
      totalQuestions: DRILL_QUESTIONS.length,
      correctCount: 0,
      points: 0,
      bestStreak: 0,
      accuracyPct: 0,
      history: [],
      updatedAt: null,
    },
    campaign: {
      completed: false,
      quartersCompleted: 0,
      totalQuarters: SCENARIOS.length,
      score: 0,
      maxScore: SCENARIOS.length * 100,
      efficiencyPct: 0,
      history: [],
      updatedAt: null,
    },
    quizBank: {
      completed: false,
      answeredCount: 0,
      totalQuestions: ECONOMICS_QUIZ_BANK.length,
      correctCount: 0,
      accuracyPct: 0,
      topicBreakdown: initialTopicBreakdown,
      updatedAt: null,
    },
    assessment: {
      examCompleted: false,
      examQuestionsAnswered: 0,
      examTotalQuestions: 5,
      examPerfectCount: 0,
      examItemAccuracyPct: 0,
      examDetIdRatePct: 0,
      practiceCompleted: 0,
      practicePerfect: 0,
      bestStreak: 0,
      examAttempts: [],
      allAttempts: [],
      updatedAt: null,
    },
  };
}

function loadAssignmentState(): AssignmentState {
  const base = createInitialState();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(ASSIGNMENT_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AssignmentState>;
    const urlDefaults = readUrlDefaults();

    return {
      profile: {
        ...base.profile,
        ...(parsed.profile || {}),
        ...(urlDefaults.courseSection && !parsed.profile?.courseSection
          ? { courseSection: urlDefaults.courseSection }
          : {}),
        ...(urlDefaults.assignmentTitle ? { assignmentTitle: urlDefaults.assignmentTitle } : {}),
        ...(urlDefaults.instructorName ? { instructorName: urlDefaults.instructorName } : {}),
      },
      drill: { ...base.drill, ...(parsed.drill || {}), totalQuestions: DRILL_QUESTIONS.length },
      campaign: {
        ...base.campaign,
        ...(parsed.campaign || {}),
        totalQuarters: SCENARIOS.length,
        maxScore: SCENARIOS.length * 100,
      },
      quizBank: {
        ...base.quizBank,
        ...(parsed.quizBank || {}),
        totalQuestions: ECONOMICS_QUIZ_BANK.length,
      },
      assessment: { ...base.assessment, ...(parsed.assessment || {}) },
    };
  } catch {
    return base;
  }
}

interface AssignmentContextValue {
  state: AssignmentState;
  summary: ScoreSheetSummary;
  resetVersion: number;
  isScoreSheetOpen: boolean;
  openScoreSheet: () => void;
  closeScoreSheet: () => void;
  updateProfile: (patch: Partial<StudentProfile>) => void;
  updateDrillProgress: (next: DrillProgress) => void;
  updateCampaignProgress: (next: CampaignProgress) => void;
  updateQuizBankProgress: (next: QuizBankProgress) => void;
  updateAssessmentProgress: (next: AssessmentProgress) => void;
  resetAllAssignmentScores: () => void;
}

const AssignmentContext = createContext<AssignmentContextValue | null>(null);

export const AssignmentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AssignmentState>(() => loadAssignmentState());
  const [isScoreSheetOpen, setIsScoreSheetOpen] = useState<boolean>(false);
  const [resetVersion, setResetVersion] = useState<number>(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(ASSIGNMENT_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const updateProfile = useCallback((patch: Partial<StudentProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...patch,
      },
    }));
  }, []);

  const updateDrillProgress = useCallback((next: DrillProgress) => {
    setState((prev) => ({
      ...prev,
      drill: next,
    }));
  }, []);

  const updateCampaignProgress = useCallback((next: CampaignProgress) => {
    setState((prev) => ({
      ...prev,
      campaign: next,
    }));
  }, []);

  const updateQuizBankProgress = useCallback((next: QuizBankProgress) => {
    setState((prev) => ({
      ...prev,
      quizBank: next,
    }));
  }, []);

  const updateAssessmentProgress = useCallback((next: AssessmentProgress) => {
    setState((prev) => ({
      ...prev,
      assessment: next,
    }));
  }, []);

  const resetAllAssignmentScores = useCallback(() => {
    try {
      window.localStorage.removeItem('micro_econ_quiz_bank_v1');
    } catch {
      // Ignore storage errors
    }
    setState((prev) => {
      const fresh = createInitialState();
      return {
        ...fresh,
        profile: {
          ...prev.profile,
          startedAt: new Date().toISOString(),
        },
      };
    });
    setResetVersion((v) => v + 1);
  }, []);

  const summary = useMemo(() => buildScoreSheetSummary(state), [state]);

  const value = useMemo<AssignmentContextValue>(
    () => ({
      state,
      summary,
      resetVersion,
      isScoreSheetOpen,
      openScoreSheet: () => setIsScoreSheetOpen(true),
      closeScoreSheet: () => setIsScoreSheetOpen(false),
      updateProfile,
      updateDrillProgress,
      updateCampaignProgress,
      updateQuizBankProgress,
      updateAssessmentProgress,
      resetAllAssignmentScores,
    }),
    [
      state,
      summary,
      resetVersion,
      isScoreSheetOpen,
      updateProfile,
      updateDrillProgress,
      updateCampaignProgress,
      updateQuizBankProgress,
      updateAssessmentProgress,
      resetAllAssignmentScores,
    ]
  );

  return <AssignmentContext.Provider value={value}>{children}</AssignmentContext.Provider>;
};

export function useAssignment(): AssignmentContextValue {
  const ctx = useContext(AssignmentContext);
  if (!ctx) {
    throw new Error('useAssignment must be used within an AssignmentProvider');
  }
  return ctx;
}
