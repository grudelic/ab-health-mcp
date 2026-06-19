import { AssessmentError } from '../services/assessment/errors.js';
import type {
  AnswerValue,
  AssessmentSession,
  ProgressSnapshot,
  QuestionDefinition,
  Recommendation,
} from '../services/assessment/types.js';
import type { QuestionnaireEngine } from './engine.js';

type QuestionId =
  | 'support_goal'
  | 'urgency'
  | 'has_assessment'
  | 'daily_living_support'
  | 'personal_care_support'
  | 'dementia_support'
  | 'mobility_accessibility'
  | 'preferred_location';

const QUESTION_ORDER: readonly QuestionId[] = [
  'support_goal',
  'urgency',
  'has_assessment',
  'daily_living_support',
  'personal_care_support',
  'dementia_support',
  'mobility_accessibility',
  'preferred_location',
] as const;

const QUESTIONS: Record<QuestionId, QuestionDefinition> = {
  support_goal: {
    questionId: 'support_goal',
    text: 'What kind of help are they hoping to find today?',
    helpText: 'Choose the option that best matches the current need.',
    responseType: 'single_select',
    required: true,
    options: [
      { value: 'care_home', label: 'Finding a care home' },
      { value: 'health_supports', label: 'Getting help with health or daily activities' },
      { value: 'both', label: 'Both - a place to live and health supports' },
    ],
  },
  urgency: {
    questionId: 'urgency',
    text: 'How soon might care or support be needed?',
    responseType: 'single_select',
    required: true,
    options: [
      { value: 'soon', label: 'Soon or right away' },
      { value: 'within_6_to_12_months', label: 'Within 6 to 12 months' },
      { value: 'within_1_to_2_years', label: 'Within the next year or two' },
      { value: 'exploring', label: 'Just exploring options for now' },
    ],
  },
  has_assessment: {
    questionId: 'has_assessment',
    text: 'Has an Assisted Living Alberta or Continuing Care assessment already been completed?',
    responseType: 'single_select',
    required: true,
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
      { value: 'not_sure', label: 'Not sure' },
    ],
  },
  daily_living_support: {
    questionId: 'daily_living_support',
    text: 'Would help with daily living activities such as meals, housekeeping, or laundry improve their quality of life?',
    responseType: 'single_select',
    required: true,
    options: [
      { value: 'big_difference', label: 'Yes, it would make a big difference' },
      { value: 'would_help', label: 'Yes, it would help' },
      { value: 'not_needed', label: 'No, not needed right now' },
      { value: 'not_sure', label: 'Not sure' },
    ],
  },
  personal_care_support: {
    questionId: 'personal_care_support',
    text: 'Do they need help with personal care, medications, or ongoing health support?',
    responseType: 'multi_select',
    required: true,
    options: [
      { value: 'bathing', label: 'Bathing and dressing' },
      { value: 'medications', label: 'Medication support' },
      { value: 'meals', label: 'Meal setup or feeding support' },
      { value: 'nursing', label: 'Ongoing nursing support' },
      { value: 'none', label: 'None of these right now' },
    ],
  },
  dementia_support: {
    questionId: 'dementia_support',
    text: 'Are memory loss, dementia, or safety concerns part of the reason support is needed?',
    responseType: 'single_select',
    required: true,
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
      { value: 'not_sure', label: 'Not sure' },
    ],
  },
  mobility_accessibility: {
    questionId: 'mobility_accessibility',
    text: 'Are mobility or accessibility supports important when choosing accommodation?',
    responseType: 'multi_select',
    required: true,
    options: [
      { value: 'walker', label: 'Walker friendly layout' },
      { value: 'wheelchair', label: 'Wheelchair accessibility' },
      { value: 'elevator', label: 'Elevator access' },
      { value: 'fall_risk', label: 'Enhanced fall prevention' },
      { value: 'none', label: 'No special accessibility requirements' },
    ],
  },
  preferred_location: {
    questionId: 'preferred_location',
    text: 'What location should the recommendation prioritize?',
    helpText: 'A city, region, or community name is enough.',
    responseType: 'text',
    required: true,
  },
};

function hasAnswer(session: AssessmentSession, questionId: QuestionId): boolean {
  return session.answers[questionId] !== undefined;
}

function getStringAnswer(session: AssessmentSession, questionId: QuestionId): string | undefined {
  const value = session.answers[questionId]?.value;
  return typeof value === 'string' ? value : undefined;
}

function getStringArrayAnswer(session: AssessmentSession, questionId: QuestionId): readonly string[] {
  const value = session.answers[questionId]?.value;
  return Array.isArray(value) ? value : [];
}

function includesAnswer(values: readonly string[], value: string): boolean {
  return values.includes(value);
}

export class DefaultQuestionnaireEngine implements QuestionnaireEngine {
  public getQuestionnaireVersion(): string {
    return 'assisted-living-v1';
  }

  public getInitialQuestion(): QuestionDefinition {
    return QUESTIONS.support_goal;
  }

  public getQuestionById(questionId: string): QuestionDefinition | null {
    return (QUESTIONS as Record<string, QuestionDefinition | undefined>)[questionId] ?? null;
  }

  public getNextQuestion(session: AssessmentSession): QuestionDefinition | null {
    for (const questionId of QUESTION_ORDER) {
      if (!hasAnswer(session, questionId)) {
        return QUESTIONS[questionId];
      }
    }

    return null;
  }

  public validateAnswer(question: QuestionDefinition, answer: unknown): AnswerValue {
    switch (question.responseType) {
      case 'single_select':
        if (typeof answer !== 'string') {
          throw new AssessmentError('invalid_answer', `Question '${question.questionId}' requires a single string value.`, 400);
        }
        this.ensureOptionValue(question, answer);
        return answer;
      case 'multi_select':
        if (!Array.isArray(answer) || answer.some((value) => typeof value !== 'string')) {
          throw new AssessmentError('invalid_answer', `Question '${question.questionId}' requires an array of string values.`, 400);
        }
        if (answer.length === 0) {
          throw new AssessmentError('invalid_answer', `Question '${question.questionId}' requires at least one selected value.`, 400);
        }
        for (const value of answer) {
          this.ensureOptionValue(question, value);
        }
        return [...new Set(answer)];
      case 'boolean':
        if (typeof answer !== 'boolean') {
          throw new AssessmentError('invalid_answer', `Question '${question.questionId}' requires a boolean value.`, 400);
        }
        return answer;
      case 'number':
        if (typeof answer !== 'number' || !Number.isFinite(answer)) {
          throw new AssessmentError('invalid_answer', `Question '${question.questionId}' requires a numeric value.`, 400);
        }
        return answer;
      case 'text':
        if (typeof answer !== 'string' || answer.trim().length === 0) {
          throw new AssessmentError('invalid_answer', `Question '${question.questionId}' requires a non-empty text response.`, 400);
        }
        return answer.trim();
    }
  }

  public canGenerateRecommendations(session: AssessmentSession): boolean {
    return this.getNextQuestion(session) === null;
  }

  public generateRecommendations(session: AssessmentSession): readonly Recommendation[] {
    if (!this.canGenerateRecommendations(session)) {
      throw new AssessmentError(
        'recommendation_not_ready',
        'Recommendations cannot be generated until all required questionnaire answers are complete.',
        409,
      );
    }

    const supportGoal = getStringAnswer(session, 'support_goal');
    const urgency = getStringAnswer(session, 'urgency');
    const hasAssessment = getStringAnswer(session, 'has_assessment');
    const personalCare = getStringArrayAnswer(session, 'personal_care_support');
    const accessibility = getStringArrayAnswer(session, 'mobility_accessibility');
    const dementiaSupport = getStringAnswer(session, 'dementia_support');
    const location = getStringAnswer(session, 'preferred_location') ?? 'their preferred Alberta location';

    const needsNursing = includesAnswer(personalCare, 'nursing');
    const needsMedicationSupport = includesAnswer(personalCare, 'medications');
    const needsPersonalCare =
      includesAnswer(personalCare, 'bathing') ||
      includesAnswer(personalCare, 'meals') ||
      needsMedicationSupport ||
      needsNursing;

    if (hasAssessment !== 'yes') {
      return [
        {
          recommendationId: 'rec_assessment_required',
          category: 'assessment_required',
          title: 'Arrange a Continuing Care assessment first',
          summary:
            'The next best step is a formal Assisted Living Alberta or Continuing Care assessment before accommodation placement decisions are finalized.',
          nextSteps: [
            'Request a Continuing Care assessment through Alberta services.',
            'Prepare details about daily living, health, and safety needs.',
            `Note the preferred location: ${location}.`,
          ],
          rationale: [
            'An official assessment has not been confirmed.',
            `Urgency is currently marked as '${urgency ?? 'unknown'}'.`,
            `Support goal is '${supportGoal ?? 'unknown'}'.`,
          ],
        },
      ];
    }

    if (dementiaSupport === 'yes') {
      return [
        {
          recommendationId: 'rec_memory_support',
          category: 'memory_support',
          title: 'Prioritize memory-support accommodation options',
          summary:
            'Accommodation with structured memory care, supervision, and safety supports is likely the strongest fit based on the current answers.',
          nextSteps: [
            `Focus the search on memory-support programs in ${location}.`,
            'Confirm what level of supervision is available overnight.',
            'Review wandering, fall-risk, and medication support needs with Continuing Care.',
          ],
          rationale: [
            'Dementia or memory-related support was identified.',
            needsPersonalCare
              ? 'Personal care and health support needs were also reported.'
              : 'Support needs appear centered on safety and supervision.',
            accessibility.length > 0
              ? `Accessibility priorities were noted: ${accessibility.join(', ')}.`
              : 'No additional accessibility requirements were supplied.',
          ],
        },
      ];
    }

    if (needsNursing || (needsPersonalCare && supportGoal === 'both' && urgency === 'soon')) {
      return [
        {
          recommendationId: 'rec_higher_support',
          category: 'higher_support_continuing_care',
          title: 'Explore higher-support continuing care options',
          summary:
            'A higher-support continuing care setting may be the most appropriate match because care needs appear more intensive and time-sensitive.',
          nextSteps: [
            `Ask about higher-support continuing care options in ${location}.`,
            'Review nursing availability, medication administration, and overnight care supports.',
            'Confirm whether an urgent placement pathway is available.',
          ],
          rationale: [
            needsNursing ? 'Ongoing nursing support was selected.' : 'Multiple personal care supports were selected and care is needed soon.',
            `Support goal is '${supportGoal ?? 'unknown'}'.`,
            `Urgency is '${urgency ?? 'unknown'}'.`,
          ],
        },
      ];
    }

    if (needsPersonalCare || supportGoal === 'both') {
      return [
        {
          recommendationId: 'rec_supportive_living',
          category: 'supportive_living',
          title: 'Supportive living is likely worth exploring',
          summary:
            'Supportive living appears to fit because accommodation is needed alongside help with daily living or personal care.',
          nextSteps: [
            `Look for supportive living options in ${location}.`,
            'Compare medication support, meals, and personal care availability.',
            'Confirm accessibility features before narrowing choices.',
          ],
          rationale: [
            'Accommodation is needed together with support for daily living or health needs.',
            needsMedicationSupport ? 'Medication support was identified.' : 'Personal support needs were identified.',
            accessibility.length > 0
              ? `Accessibility priorities include ${accessibility.join(', ')}.`
              : 'No extra accessibility filter was provided.',
          ],
        },
      ];
    }

    return [
      {
        recommendationId: 'rec_home_and_community',
        category: 'home_and_community_care',
        title: 'Home and community care supports may be enough for now',
        summary:
          'Current answers suggest that remaining at home with community-based supports may be appropriate before moving into accommodation.',
        nextSteps: [
          `Ask about home and community care services available near ${location}.`,
          'Review meals, housekeeping, transportation, and wellness supports.',
          'Reassess accommodation needs if urgency or safety concerns increase.',
        ],
        rationale: [
          'Support needs appear lower intensity than typical accommodation placement.',
          'Personal care requirements were limited based on the current answers.',
          `Support goal is '${supportGoal ?? 'unknown'}'.`,
        ],
      },
    ];
  }

  public computeProgress(session: AssessmentSession): ProgressSnapshot {
    const answeredCount = Object.keys(session.answers).length;
    const requiredAnsweredCount = QUESTION_ORDER.filter((questionId) => hasAnswer(session, questionId)).length;
    const completionPercent = Math.round((requiredAnsweredCount / QUESTION_ORDER.length) * 100);

    return {
      answeredCount,
      requiredAnsweredCount,
      completionPercent,
    };
  }

  public buildTrace(session: AssessmentSession): readonly string[] {
    return QUESTION_ORDER.filter((questionId) => hasAnswer(session, questionId)).map((questionId) => {
      const value = session.answers[questionId]?.value;
      return `branch:${questionId}=${Array.isArray(value) ? value.join('|') : String(value)}`;
    });
  }

  private ensureOptionValue(question: QuestionDefinition, answer: string): void {
    const validOptions = question.options?.map((option) => option.value) ?? [];
    if (!validOptions.includes(answer)) {
      throw new AssessmentError('invalid_answer', `Answer '${answer}' is not valid for question '${question.questionId}'.`, 400, {
        questionId: question.questionId,
        allowedValues: validOptions,
      });
    }
  }
}
