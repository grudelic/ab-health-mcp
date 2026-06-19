import { randomUUID } from 'node:crypto';

import { AssessmentError } from './errors.js';
import type {
  AnswerSource,
  AssessmentSession,
  QuestionDefinition,
  Recommendation,
} from './types.js';
import type { QuestionnaireEngine } from '../../questionnaire/engine.js';
import type { SessionStore } from './session-store.js';

export interface StartAssessmentInput {
  readonly questionnaireVersion?: string;
  readonly locale?: string;
  readonly channel?: string;
  readonly userContext?: {
    readonly authenticated?: boolean;
    readonly userId?: string;
    readonly postalCode?: string;
  };
}

export interface SubmitAnswerInput {
  readonly assessmentId: string;
  readonly questionId: string;
  readonly answer: unknown;
  readonly source?: AnswerSource;
}

export interface ResetAssessmentInput {
  readonly assessmentId: string;
  readonly preserveAuditHistory?: boolean;
}

export class AssessmentService {
  public constructor(
    private readonly store: SessionStore,
    private readonly engine: QuestionnaireEngine,
  ) {}

  public async startAssessment(input: StartAssessmentInput = {}): Promise<AssessmentSession> {
    const now = new Date().toISOString();
    const nextQuestion = this.engine.getInitialQuestion();

    const session: AssessmentSession = {
      assessmentId: randomUUID(),
      questionnaireVersion: input.questionnaireVersion ?? this.engine.getQuestionnaireVersion(),
      status: 'in_progress',
      answers: {},
      answerHistory: [],
      currentQuestionId: nextQuestion?.questionId ?? null,
      readyForRecommendations: false,
      recommendations: [],
      trace: [],
      progress: {
        answeredCount: 0,
        requiredAnsweredCount: 0,
        completionPercent: 0,
      },
      createdAt: now,
      updatedAt: now,
    };

    await this.store.create(session);
    return session;
  }

  public async submitAnswer(input: SubmitAnswerInput): Promise<AssessmentSession> {
    const session = await this.requireSession(input.assessmentId);
    if (session.status === 'complete') {
      throw new AssessmentError('assessment_complete', 'This assessment is already complete.', 409, {
        assessmentId: input.assessmentId,
      });
    }

    const question = this.requireQuestion(input.questionId);
    const activeQuestion = this.engine.getNextQuestion(session);
    if (activeQuestion && activeQuestion.questionId !== question.questionId) {
      throw new AssessmentError(
        'question_not_answerable',
        `Question '${question.questionId}' is not the next answerable question for this assessment.`,
        409,
        {
          assessmentId: input.assessmentId,
          expectedQuestionId: activeQuestion.questionId,
          receivedQuestionId: question.questionId,
        },
      );
    }

    const normalizedAnswer = this.engine.validateAnswer(question, input.answer);
    const now = new Date().toISOString();
    const answerRecord = {
      questionId: question.questionId,
      value: normalizedAnswer,
      source: input.source ?? 'user',
      answeredAt: now,
    } as const;

    const answers = {
      ...session.answers,
      [question.questionId]: answerRecord,
    };

    const answerHistory = [...session.answerHistory, answerRecord];
    const draftSession: AssessmentSession = {
      ...session,
      answers,
      answerHistory,
      updatedAt: now,
    };

    const nextQuestion = this.engine.getNextQuestion(draftSession);
    const readyForRecommendations = this.engine.canGenerateRecommendations(draftSession);
    const progress = this.engine.computeProgress(draftSession);
    const trace = this.engine.buildTrace(draftSession);
    const status = readyForRecommendations ? 'complete' : 'in_progress';

    const updated = await this.store.update(session.assessmentId, {
      answers,
      answerHistory,
      currentQuestionId: nextQuestion?.questionId ?? null,
      readyForRecommendations,
      progress,
      trace,
      status,
      updatedAt: now,
    });

    if (!updated) {
      throw new AssessmentError('internal_error', 'Assessment state could not be persisted after answering.', 500);
    }

    return updated;
  }

  public async getNextQuestion(assessmentId: string): Promise<QuestionDefinition | null> {
    const session = await this.requireSession(assessmentId);
    return this.engine.getNextQuestion(session);
  }

  public async getCurrentState(assessmentId: string): Promise<AssessmentSession> {
    return this.requireSession(assessmentId);
  }

  public async getRecommendations(assessmentId: string): Promise<readonly Recommendation[]> {
    const session = await this.requireSession(assessmentId);
    if (!session.readyForRecommendations) {
      throw new AssessmentError(
        'recommendation_not_ready',
        'Recommendations are not ready yet because required answers are still missing.',
        409,
        {
          assessmentId,
          nextQuestionId: session.currentQuestionId,
        },
      );
    }

    if (session.recommendations.length > 0) {
      return session.recommendations;
    }

    const recommendations = this.engine.generateRecommendations(session);
    const updated = await this.store.update(assessmentId, {
      recommendations,
      updatedAt: new Date().toISOString(),
    });

    if (!updated) {
      throw new AssessmentError('internal_error', 'Assessment state could not be persisted after recommendations.', 500);
    }

    return recommendations;
  }

  public async resetAssessment(input: ResetAssessmentInput | string): Promise<AssessmentSession> {
    const assessmentId = typeof input === 'string' ? input : input.assessmentId;
    const preserveAuditHistory = typeof input === 'string' ? true : input.preserveAuditHistory !== false;
    const session = await this.requireSession(assessmentId);
    const now = new Date().toISOString();
    const nextQuestion = this.engine.getInitialQuestion();

    const resetState = await this.store.update(session.assessmentId, {
      status: 'in_progress',
      answers: {},
      answerHistory: preserveAuditHistory ? session.answerHistory : [],
      currentQuestionId: nextQuestion?.questionId ?? null,
      readyForRecommendations: false,
      recommendations: [],
      trace: [],
      progress: {
        answeredCount: 0,
        requiredAnsweredCount: 0,
        completionPercent: 0,
      },
      updatedAt: now,
    });

    if (!resetState) {
      throw new AssessmentError('internal_error', 'Assessment state could not be reset.', 500);
    }

    return resetState;
  }

  private async requireSession(assessmentId: string): Promise<AssessmentSession> {
    const session = await this.store.get(assessmentId);
    if (!session) {
      throw new AssessmentError('assessment_not_found', 'Assessment session was not found.', 404, { assessmentId });
    }

    return session;
  }

  private requireQuestion(questionId: string): QuestionDefinition {
    const question = this.engine.getQuestionById(questionId);
    if (!question) {
      throw new AssessmentError('bad_request', `Unknown question '${questionId}'.`, 400, { questionId });
    }

    return question;
  }
}
