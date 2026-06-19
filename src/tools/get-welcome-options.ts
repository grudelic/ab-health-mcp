/**
 * MCP Tool: get_welcome_options
 *
 * Returns the guided starter options for first-time Claude Desktop users.
 * This gives Claude a structured way to present a native welcome experience
 * in environments where custom React UI is not available.
 */

import { formattingDirective } from './tool-factory.js';

const WELCOME_OPTIONS = [
  {
    id: 'accommodation',
    title: 'Accommodation & Continuing Care',
    prompt: 'My family member may need accommodation or continuing care. What options are available?',
    nextToolHint: 'find_accommodation',
  },
  {
    id: 'healthcare_services',
    title: 'Find Healthcare Services',
    prompt: 'Help me find healthcare services near me.',
    nextToolHint: 'find_provider',
  },
  {
    id: 'appointments',
    title: 'Appointments & Booking',
    prompt: 'I would like help booking an appointment.',
    nextToolHint: 'mc_get_visits',
  },
  {
    id: 'medications_immunizations',
    title: 'Medications & Immunizations',
    prompt: 'Help me review medications and immunizations.',
    nextToolHint: 'get_medications / get_immunizations / mc_get_medications / mc_get_immunizations',
  },
  {
    id: 'family_support',
    title: 'Support for Family Members',
    prompt: 'I need help supporting a family member with their care needs.',
    nextToolHint: 'mc_list_proxy_access or find_accommodation, depending on the request',
  },
  {
    id: 'health_question',
    title: 'Ask a Health Question',
    prompt: 'I have a health-related question and would like guidance.',
    nextToolHint: 'Use the relevant health-record tool after clarifying the question',
  },
] as const;

export const getWelcomeOptionsTool = {
  name: 'get_welcome_options',
  description:
    'Get the six starter options for first-time Claude Desktop users of the Alberta Digital Care Coordinator. Use when the conversation is brand new, the user asks for help broadly, or the user wants a menu of what this assistant can do.',
  handler: async () => ({
    content: [
      formattingDirective('grouped_tables'),
      {
        type: 'text' as const,
        text: JSON.stringify({
          title: 'Alberta Digital Care Coordinator',
          subtitle: 'How can I help you today?',
          instructions:
            'Present these as a numbered list. Ask the user to reply with a number or describe what they need. If they choose an option, reuse the starter prompt or move into the hinted tool flow after brief clarification.',
          options: WELCOME_OPTIONS,
        }),
      },
    ],
  }),
};
