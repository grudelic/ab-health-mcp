/**
 * MCP Tool: find_accommodation
 *
 * Public Alberta continuing-care accommodation guidance. Translates health,
 * accessibility, dementia, and location needs into a navigator-oriented
 * questionnaire path plus suggested accommodation categories.
 */

import {
  buildAccommodationNavigationPlan,
  type AccommodationPlanArgs,
} from '../api/alberta-navigator-client.js';
import { formattingDirective } from './tool-factory.js';

export const findAccommodationTool = {
  name: 'find_accommodation',
  description:
    'Turn a patient or caregiver situation into Alberta accommodation-search guidance using the Assisted Living Navigation Portal workflow. Use for questions like "help me find a care home for someone with dementia in Calgary", "what accommodation should I look for if my mom needs wheelchair access and medication help", or "guide me through the Alberta navigator based on medical status, accessibility, and location". Returns recommended questionnaire answers, likely accommodation types to explore, search filters, and a ready-to-use Claude prompt. Public guidance only — not an eligibility or placement decision.',
  handler: async (args: AccommodationPlanArgs) => {
    try {
      const plan = buildAccommodationNavigationPlan(args);

      return {
        content: [
          formattingDirective('summary_sections'),
          {
            type: 'text' as const,
            text: JSON.stringify({
              source: 'alnavigator.alberta.ca (public assisted living navigator)',
              input: args,
              plan,
            }),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text' as const,
            text: error instanceof Error ? error.message : 'Unknown error while building accommodation guidance.',
          },
        ],
        isError: true,
      };
    }
  },
};
