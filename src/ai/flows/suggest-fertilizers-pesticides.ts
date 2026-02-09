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

const RecommendationSchema = z.object({
  name: z.string().describe('The commercial name of the recommended product.'),
  description: z
    .string()
    .describe(
      'Instructions on how to apply the product and the recommended dosage.'
    ),
  imageUrl: z
    .string()
    .url()
    .describe(
      'A placeholder image URL for the product. It must be from picsum.photos.'
    ),
  imageHint: z
    .string()
    .describe(
      'One or two keywords for a real image of the product. For example: "fertilizer bag"'
    ),
});

const SuggestFertilizersPesticidesOutputSchema = z.object({
  fertilizerRecommendations: z
    .array(RecommendationSchema)
    .describe('A list of fertilizer recommendations to treat the disease.'),
  pesticideRecommendations: z
    .array(RecommendationSchema)
    .describe('A list of pesticide recommendations to control the disease.'),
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

  For each fertilizer and pesticide recommendation, provide the product name, a description of its use, a placeholder image URL, and a hint for a real image. The image should look like product packaging that a farmer would find in a store (e.g., a bottle of liquid, a bag of powder, or a packet).
  The image URL must be from picsum.photos in the format https://picsum.photos/seed/{a-random-word}/400/300. Use a different random word for each image.
  For the image hint, provide one or two keywords that could be used to find a real image of the commercial product packaging, like "fertilizer bottle", "pesticide powder bag", "liquid fungicide bottle", or "granular insecticide packet".

  Respond with a JSON object that adheres to the output schema.`,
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
