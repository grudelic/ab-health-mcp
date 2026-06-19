export type AssessmentStatus = 'in_progress' | 'complete';
export type AnswerSource = 'user' | 'inferred' | 'imported';
export type QuestionResponseType = 'single_select' | 'multi_select' | 'boolean' | 'text' | 'number';
export type AnswerValue = string | boolean | number | string[];

export interface QuestionOption {
  readonly value: string;
  readonly label: string;
}

export interface QuestionDefinition {
  readonly questionId: string;
  readonly text: string;
  readonly helpText?: string;
  readonly responseType: QuestionResponseType;
  readonly required: boolean;
  readonly options?: readonly QuestionOption[];
}

export interface AnswerRecord {
  readonly questionId: string;
  readonly value: AnswerValue;
  readonly source: AnswerSource;
  readonly answeredAt: string;
}

export interface Recommendation {
  readonly recommendationId: string;
  readonly category:
    | 'home_and_community_care'
    | 'supportive_living'
    | 'higher_support_continuing_care'
    | 'memory_support'
    | 'assessment_required';
  readonly title: string;
  readonly summary: string;
  readonly nextSteps: readonly string[];
  readonly rationale: readonly string[];
}

export interface ProgressSnapshot {
  readonly answeredCount: number;
  readonly requiredAnsweredCount: number;
  readonly completionPercent: number;
}

export interface AssessmentSession {
  readonly assessmentId: string;
  readonly questionnaireVersion: string;
  readonly status: AssessmentStatus;
  readonly answers: Record<string, AnswerRecord>;
  readonly answerHistory: readonly AnswerRecord[];
  readonly currentQuestionId: string | null;
  readonly readyForRecommendations: boolean;
  readonly recommendations: readonly Recommendation[];
  readonly trace: readonly string[];
  readonly progress: ProgressSnapshot;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AssessmentSessionUpdate {
  readonly status?: AssessmentStatus;
  readonly answers?: Record<string, AnswerRecord>;
  readonly answerHistory?: readonly AnswerRecord[];
  readonly currentQuestionId?: string | null;
  readonly readyForRecommendations?: boolean;
  readonly recommendations?: readonly Recommendation[];
  readonly trace?: readonly string[];
  readonly progress?: ProgressSnapshot;
  readonly updatedAt?: string;
}
