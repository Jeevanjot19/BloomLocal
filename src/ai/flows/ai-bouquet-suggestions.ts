
'use server';

/**
 * @fileOverview An AI agent to suggest flower and accessory combinations for bouquets.
 *
 * - suggestBouquet - A function that suggests flower and accessory combinations.
 * - SuggestBouquetInput - The input type for the suggestBouquet function.
 * - SuggestBouquetOutput - The return type for the suggestBouquet function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestBouquetInputSchema = z.object({
  occasion: z
    .string()
    .describe('The occasion for the bouquet (e.g., birthday, anniversary, wedding).'),
  preferences: z
    .string()
    .describe(
      'The customer preferences for the bouquet, including preferred colors, flower types, and style.'
    ),
});
export type SuggestBouquetInput = z.infer<typeof SuggestBouquetInputSchema>;

const SuggestBouquetOutputSchema = z.object({
  suggestions: z
    .string()
    .describe(
      'A brief, easy-to-read description of suggested flower and accessory combinations. Use bullet points for clarity.'
    ),
  reasoning: z.string().describe('A short explanation for the reasoning behind the suggested combinations.'),
});
export type SuggestBouquetOutput = z.infer<typeof SuggestBouquetOutputSchema>;

export async function suggestBouquet(
  input: SuggestBouquetInput
): Promise<SuggestBouquetOutput> {
  return suggestBouquetFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestBouquetPrompt',
  input: {schema: SuggestBouquetInputSchema},
  output: {schema: SuggestBouquetOutputSchema},
  prompt: `You are an expert florist assistant. Your goal is to provide concise, easy-to-read suggestions for a bouquet. Keep your suggestions and reasoning brief and to the point. Use bullet points for readability.

Occasion: {{{occasion}}}
Customer Preferences: {{{preferences}}}

Provide a short description of the suggested flower and accessory combinations.
Briefly explain the reasoning behind your suggestions.

Keep the tone creative and elegant, but make the response scannable and not a long paragraph.
`,
});

const suggestBouquetFlow = ai.defineFlow(
  {
    name: 'suggestBouquetFlow',
    inputSchema: SuggestBouquetInputSchema,
    outputSchema: SuggestBouquetOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error('Failed to generate bouquet suggestions.');
    }
    return output;
  }
);
