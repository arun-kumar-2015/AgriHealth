'use server';
/**
 * @fileOverview Identifies the crop from an image.
 *
 * - identifyCrop - A function that identifies the crop from an image.
 * - IdentifyCropInput - The input type for the identifyCrop function.
 * - IdentifyCropOutput - The return type for the identifyCrop function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IdentifyCropInputSchema = z.object({
  imageDataUri: z
    .string()
    .describe(
      "A photo of a plant, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type IdentifyCropInput = z.infer<typeof IdentifyCropInputSchema>;

const IdentifyCropOutputSchema = z.object({
  crop: z.string().describe('The identified type of crop (e.g., Tomato, Potato).'),
});
export type IdentifyCropOutput = z.infer<typeof IdentifyCropOutputSchema>;

export async function identifyCrop(
  input: IdentifyCropInput
): Promise<IdentifyCropOutput> {
  return identifyCropFlow(input);
}

const prompt = ai.definePrompt({
  name: 'identifyCropPrompt',
  input: {schema: IdentifyCropInputSchema},
  output: {schema: IdentifyCropOutputSchema},
  prompt: `You are an expert botanist. Identify the specific crop from the following image.

Photo: {{media url=imageDataUri}}

Respond with a JSON object that adheres to the output schema. Only return the name of the crop. For example: "Tomato".`,
});

const identifyCropFlow = ai.defineFlow(
  {
    name: 'identifyCropFlow',
    inputSchema: IdentifyCropInputSchema,
    outputSchema: IdentifyCropOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
