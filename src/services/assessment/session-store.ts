import type { AssessmentSession, AssessmentSessionUpdate } from './types.js';

export interface SessionStore {
  create(session: AssessmentSession): Promise<void>;
  get(assessmentId: string): Promise<AssessmentSession | null>;
  update(assessmentId: string, update: AssessmentSessionUpdate): Promise<AssessmentSession | null>;
  delete(assessmentId: string): Promise<boolean>;
}

export class InMemorySessionStore implements SessionStore {
  private readonly sessions = new Map<string, AssessmentSession>();

  public async create(session: AssessmentSession): Promise<void> {
    this.sessions.set(session.assessmentId, session);
  }

  public async get(assessmentId: string): Promise<AssessmentSession | null> {
    return this.sessions.get(assessmentId) ?? null;
  }

  public async update(assessmentId: string, update: AssessmentSessionUpdate): Promise<AssessmentSession | null> {
    const current = this.sessions.get(assessmentId);
    if (!current) {
      return null;
    }

    const next: AssessmentSession = {
      ...current,
      ...update,
      answers: update.answers ?? current.answers,
      answerHistory: update.answerHistory ?? current.answerHistory,
      recommendations: update.recommendations ?? current.recommendations,
      trace: update.trace ?? current.trace,
      progress: update.progress ?? current.progress,
    };

    this.sessions.set(assessmentId, next);
    return next;
  }

  public async delete(assessmentId: string): Promise<boolean> {
    return this.sessions.delete(assessmentId);
  }
}
