'use server';
/**
 * @fileOverview Recommends fertilizers and pesticides for a detected plant disease.
 *
 * - suggestFertilizersPesticides - A function that handles the recommendation process.
 * - SuggestFertilizersPesticidesInput - The input type for the suggestFertilizersPesticides function.
 * - SuggestFertilizersPesticidesOutput - The return type for the suggestFertilizersPesticides function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestFertilizersPesticidesInputSchema = z.object({
  crop: z.string().describe('The type of crop affected by the disease.'),
  diseaseName: z.string().describe('The name of the detected disease.'),
  symptoms: z.string().describe('The symptoms observed in the affected crop.'),
  availableResources: z
    .string()
    .describe(
      'Information about the resources (e.g., equipment, budget) available to the farmer.'
    ),
});
export type SuggestFertilizersPesticidesInput = z.infer<
  typeof SuggestFertilizersPesticidesInputSchema
>;

const SuggestFertilizersPesticidesOutputSchema = z.object({
  fertilizerRecommendations: z
    .string()
    .describe('Recommendations for fertilizers to treat the disease.'),
  pesticideRecommendations: z
    .string()
    .describe('Recommendations for pesticides to control the disease.'),
  additionalNotes: z
    .string()
    .optional()
    .describe('Any additional notes or precautions for the farmer.'),
});
export type SuggestFertilizersPesticidesOutput = z.infer<
  typeof SuggestFertilizersPesticidesOutputSchema
>;

export async function suggestFertilizersPesticides(
  input: SuggestFertilizersPesticidesInput
): Promise<SuggestFertilizersPesticidesOutput> {
  return suggestFertilizersPesticidesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestFertilizersPesticidesPrompt',
  input: {schema: SuggestFertilizersPesticidesInputSchema},
  output: {schema: SuggestFertilizersPesticidesOutputSchema},
  prompt: `You are an expert agricultural advisor, specialized in recommending fertilizer and pesticide treatments for plant diseases.

  Given the following information about a crop disease, provide specific recommendations for fertilizers and pesticides to control the disease, taking into account the farmer's available resources.

  Crop: {{{crop}}}
  Disease Name: {{{diseaseName}}}
  Symptoms: {{{symptoms}}}
  Available Resources: {{{availableResources}}}

  Format your response as follows:

  Fertilizer Recommendations: [Specific fertilizer recommendations]
  Pesticide Recommendations: [Specific pesticide recommendations]
  Additional Notes: [Any additional precautions or advice]`,
});

const suggestFertilizersPesticidesFlow = ai.defineFlow(
  {
    name: 'suggestFertilizersPesticidesFlow',
    inputSchema: SuggestFertilizersPesticidesInputSchema,
    outputSchema: SuggestFertilizersPesticidesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
