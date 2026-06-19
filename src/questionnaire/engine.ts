import type {
  AnswerValue,
  AssessmentSession,
  ProgressSnapshot,
  QuestionDefinition,
  Recommendation,
} from '../services/assessment/types.js';

export interface QuestionnaireEngine {
  getQuestionnaireVersion(): string;
  getInitialQuestion(): QuestionDefinition | null;
  getQuestionById(questionId: string): QuestionDefinition | null;
  getNextQuestion(session: AssessmentSession): QuestionDefinition | null;
  validateAnswer(question: QuestionDefinition, answer: unknown): AnswerValue;
  canGenerateRecommendations(session: AssessmentSession): boolean;
  generateRecommendations(session: AssessmentSession): readonly Recommendation[];
  computeProgress(session: AssessmentSession): ProgressSnapshot;
  buildTrace(session: AssessmentSession): readonly string[];
}
