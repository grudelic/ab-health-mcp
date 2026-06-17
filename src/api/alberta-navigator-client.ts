/**
 * Alberta Assisted Living Navigator guidance helpers.
 *
 * This module does not make authenticated health-record calls. It translates a
 * caregiver or patient situation into a structured accommodation search plan
 * aligned with the public Alberta navigator questionnaire and continuing-care
 * search workflow.
 */

export const NAVIGATOR_URL = 'https://alnavigator.alberta.ca/guided-pathway-questionnaire';
export const CONTINUING_CARE_SERVICES_URL = 'https://alnavigator.alberta.ca/continuing-care-services';
export const HOME_AND_COMMUNITY_CARE_URL = 'https://www.albertahealthservices.ca/cc/Page15488.aspx';

export type HousingGoal = 'care_home' | 'health_supports' | 'both';
export type Urgency = 'soon' | 'within_6_to_12_months' | 'within_1_to_2_years' | 'exploring';
export type AssessmentStatus = 'yes' | 'no' | 'not_sure';
export type SupportNeedLevel = 'big_difference' | 'would_help' | 'not_needed' | 'not_sure';

export interface AccommodationPlanArgs {
  housing_goal?: HousingGoal;
  urgency?: Urgency;
  has_assisted_living_assessment?: AssessmentStatus;
  daily_living_support?: SupportNeedLevel;
  personal_care_support?: SupportNeedLevel;
  nursing_support?: SupportNeedLevel;
  conditions?: string[];
  medical_status_notes?: string;
  accessibility_needs?: string[];
  dementia_support_needed?: boolean;
  cognitive_support_needed?: boolean;
  wheelchair_access_needed?: boolean;
  secure_memory_care_needed?: boolean;
  location?: string;
  postal_code?: string;
  radius_km?: number;
}

export interface AccommodationPlan {
  navigatorUrl: string;
  continuingCareServicesUrl: string;
  homeAndCommunityCareUrl: string;
  questionnairePath: Array<{ question: string; recommendedAnswer: string; reason: string }>;
  inferredNeeds: string[];
  recommendedAccommodationTypes: string[];
  suggestedSearchFilters: Record<string, unknown>;
  recommendedPrompt: string;
  nextSteps: string[];
  disclaimer: string;
}

const SUPPORT_LABELS: Record<SupportNeedLevel, string> = {
  big_difference: 'Would make a big difference',
  would_help: 'Would help',
  not_needed: 'Not needed right now',
  not_sure: 'Not sure',
};

const CONDITION_FLAGS = {
  dementia: ['dementia', 'alzheimer', 'alzheimer-type', 'memory loss', 'cognitive decline', 'wandering'],
  mobility: ['wheelchair', 'walker', 'fall risk', 'falls', 'transfer', 'mobility', 'stroke', 'parkinson'],
  nursing: ['oxygen', 'catheter', 'wound care', 'insulin', 'dialysis', 'feeding tube', 'complex medical', 'iv'],
  personalCare: ['bathing', 'dressing', 'toileting', 'continence', 'medication management', 'medications', 'using the bathroom'],
};

function includesAny(haystack: string, needles: string[]): boolean {
  return needles.some((needle) => haystack.includes(needle));
}

function scoreSupport(level: SupportNeedLevel | undefined): number {
  switch (level) {
    case 'big_difference':
      return 2;
    case 'would_help':
      return 1;
    case 'not_sure':
      return 1;
    default:
      return 0;
  }
}

function dedupe(values: string[]): string[] {
  return [...new Set(values)];
}

export function buildAccommodationNavigationPlan(args: AccommodationPlanArgs): AccommodationPlan {
  const textSignals = [
    ...(args.conditions ?? []),
    ...(args.accessibility_needs ?? []),
    args.medical_status_notes ?? '',
  ]
    .join(' ')
    .toLowerCase();

  const dementiaSupport =
    !!args.dementia_support_needed ||
    !!args.cognitive_support_needed ||
    !!args.secure_memory_care_needed ||
    includesAny(textSignals, CONDITION_FLAGS.dementia);
  const mobilitySupport =
    !!args.wheelchair_access_needed || includesAny(textSignals, CONDITION_FLAGS.mobility);
  const nursingSupport =
    scoreSupport(args.nursing_support) >= 1 || includesAny(textSignals, CONDITION_FLAGS.nursing);
  const personalCareSupport =
    scoreSupport(args.personal_care_support) >= 1 || includesAny(textSignals, CONDITION_FLAGS.personalCare);

  const inferredNeeds: string[] = [];
  if (dementiaSupport) inferredNeeds.push('Cognitive or dementia-related support should be considered.');
  if (args.secure_memory_care_needed || textSignals.includes('wandering')) {
    inferredNeeds.push('A secure memory-support environment may be needed.');
  }
  if (mobilitySupport) inferredNeeds.push('Mobility and accessibility barriers should be screened for wheelchair-friendly accommodation.');
  if (personalCareSupport) inferredNeeds.push('Hands-on personal care support may be needed for ADLs such as bathing, dressing, or toileting.');
  if (nursingSupport) inferredNeeds.push('Ongoing health or nursing support may be needed in addition to housing.');

  const housingGoal = args.housing_goal ?? (personalCareSupport || nursingSupport ? 'both' : 'care_home');
  const urgency = args.urgency ?? 'exploring';
  const assessmentStatus = args.has_assisted_living_assessment ?? 'not_sure';

  const recommendedAccommodationTypes: string[] = [];
  if (housingGoal === 'health_supports') {
    recommendedAccommodationTypes.push('Home and Community Care');
  }
  if (housingGoal !== 'health_supports' && !personalCareSupport && !nursingSupport && !dementiaSupport) {
    recommendedAccommodationTypes.push('Supportive living or lower-support seniors accommodation');
  }
  if (personalCareSupport || mobilitySupport) {
    recommendedAccommodationTypes.push('Supportive living with personal care supports');
  }
  if (nursingSupport) {
    recommendedAccommodationTypes.push('Higher-support continuing care accommodation');
  }
  if (dementiaSupport) {
    recommendedAccommodationTypes.push('Memory-supportive accommodation');
  }
  if (dementiaSupport && (args.secure_memory_care_needed || nursingSupport || scoreSupport(args.personal_care_support) >= 2)) {
    recommendedAccommodationTypes.push('Secure dementia-capable continuing care home');
  }
  if (recommendedAccommodationTypes.length === 0) {
    recommendedAccommodationTypes.push('General continuing care accommodation options');
  }

  const questionnairePath = [
    {
      question: 'What kind of help are they hoping to find today?',
      recommendedAnswer:
        housingGoal === 'care_home'
          ? 'Finding a care home'
          : housingGoal === 'health_supports'
            ? 'Getting help with health or daily activities'
            : 'Both – a place to live and health supports',
      reason: 'This lines up the questionnaire with whether the person needs housing, care supports, or both.',
    },
    {
      question: 'How soon might care or support be needed?',
      recommendedAnswer:
        urgency === 'soon'
          ? 'Soon – we need help or a place right away'
          : urgency === 'within_6_to_12_months'
            ? 'Within 6–12 months'
            : urgency === 'within_1_to_2_years'
              ? 'Within the next year or two'
              : 'Just exploring options for now',
      reason: 'The navigator changes its next-step guidance based on urgency.',
    },
    {
      question: 'Has a nurse or case manager from Assisted Living Alberta visited their home to talk about what kind of care might be best?',
      recommendedAnswer: assessmentStatus === 'yes' ? 'Yes' : assessmentStatus === 'no' ? 'No' : 'Not sure',
      reason: 'Assessment status affects whether the next step is direct search versus arranging a care assessment first.',
    },
    {
      question: 'Would having help with daily living activities like meals, laundry or housekeeping improve their quality of life?',
      recommendedAnswer: SUPPORT_LABELS[args.daily_living_support ?? 'would_help'],
      reason: 'Daily living assistance helps distinguish lower-support options from accommodation that includes regular help.',
    },
    {
      question: 'Would it help to have someone assist them with personal care and health needs like bathing, dressing, taking medications, or using the bathroom?',
      recommendedAnswer: SUPPORT_LABELS[args.personal_care_support ?? (dementiaSupport ? 'big_difference' : 'would_help')],
      reason: 'Personal care needs are a strong signal for more supportive accommodation types.',
    },
  ];

  const location = args.postal_code ?? args.location;
  const radiusKm = Math.min(Math.max(args.radius_km ?? 25, 1), 100);
  const accessibilityTags = dedupe([
    ...(args.accessibility_needs ?? []),
    ...(args.wheelchair_access_needed ? ['Wheelchair accessible'] : []),
    ...(dementiaSupport ? ['Dementia support'] : []),
    ...(args.secure_memory_care_needed ? ['Secure memory care'] : []),
  ]);

  const searchSummary: string[] = [];
  if (location) searchSummary.push(`location ${location}`);
  if (dementiaSupport) searchSummary.push('dementia or cognitive support');
  if (mobilitySupport) searchSummary.push('accessibility or wheelchair access');
  if (nursingSupport) searchSummary.push('higher health support');

  const recommendedPromptParts = [
    'Use the Alberta assisted living navigator to narrow accommodation options',
    searchSummary.length > 0 ? `for ${searchSummary.join(', ')}` : '',
  ].join(' ');

  const nextSteps: string[] = [];
  if (assessmentStatus !== 'yes') {
    nextSteps.push('Ask Assisted Living Alberta or Continuing Care for an assessment if placement or eligibility has not been reviewed yet.');
  }
  if (urgency === 'soon') {
    nextSteps.push('Use the navigator’s urgent-care path and contact Continuing Care directly rather than relying only on self-directed searching.');
  }
  if (housingGoal === 'health_supports') {
    nextSteps.push('Review Alberta Health Services Home and Community Care options alongside accommodation choices.');
  }
  nextSteps.push('Use the continuing care services page to compare homes after the questionnaire narrows the likely fit.');
  nextSteps.push('Confirm dementia programming, accessibility features, waitlists, and intake criteria directly with each accommodation provider.');

  return {
    navigatorUrl: NAVIGATOR_URL,
    continuingCareServicesUrl: CONTINUING_CARE_SERVICES_URL,
    homeAndCommunityCareUrl: HOME_AND_COMMUNITY_CARE_URL,
    questionnairePath,
    inferredNeeds,
    recommendedAccommodationTypes: dedupe(recommendedAccommodationTypes),
    suggestedSearchFilters: {
      location: location ?? null,
      radiusKm,
      accessibilityTags,
      dementiaSupport,
      secureMemoryCare: !!args.secure_memory_care_needed,
      wheelchairAccessNeeded: !!args.wheelchair_access_needed,
      urgency,
    },
    recommendedPrompt: `${recommendedPromptParts}. Prioritize ${dedupe(recommendedAccommodationTypes).join(', ')} and explain why each fits the medical and accessibility needs.`,
    nextSteps,
    disclaimer:
      'Accommodation guidance is informational only. Final placement, eligibility, urgency, and level-of-care decisions are determined by Alberta continuing-care assessment teams and accommodation providers.',
  };
}
