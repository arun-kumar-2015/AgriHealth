"use server";

import { suggestFertilizersPesticides } from '@/ai/flows/suggest-fertilizers-pesticides';
import { identifyCrop } from '@/ai/flows/identify-crop-flow';
import { z } from 'zod';
import type { DiseaseInfo, AgriHealthResult } from './types';

const diseases: DiseaseInfo[] = [
  {
    name: "Late Blight",
    symptoms: "Bluish-gray spots on leaves that turn brown to black. White fungal growth may appear on the underside of leaves. Stems and fruits can also be affected.",
    possibleCauses: "Caused by the fungus-like oomycete Phytophthora infestans. Thrives in cool, moist conditions with high humidity and prolonged leaf wetness.",
  },
  {
    name: "Powdery Mildew",
    symptoms: "White, powdery spots on leaves, stems, and sometimes flowers and fruit. The spots spread to cover the entire leaf surface, which may yellow and die.",
    possibleCauses: "Fungal disease that favors high humidity at night and low humidity during the day. Often occurs in shaded areas with poor air circulation.",
  },
  {
    name: "Tomato Yellow Leaf Curl Virus",
    symptoms: "Severe stunting of the plant, upward curling and yellowing of leaves. Flowers may drop, and fruit production is significantly reduced.",
    possibleCauses: "Transmitted by the silverleaf whitefly (Bemisia tabaci). The virus is not seed-borne and spreads rapidly in warm climates.",
  },
  {
    name: "Black Spot",
    symptoms: "Circular black spots with fringed edges on leaves, which then turn yellow and drop off. Can weaken the plant significantly.",
    possibleCauses: "Fungal disease Diplocarpon rosae, which overwinters on infected leaves and stems. Spreads by water splash and thrives in wet conditions.",
  }
];

const formSchema = z.object({
  crop: z.string().min(2),
  availableResources: z.string().min(10),
  image: z.any(),
});

export async function identifyCropFromImage(formData: FormData): Promise<{ data: { crop: string } | null; error: string | null }> {
  try {
    const image = formData.get('image');
    if (!image || !(image instanceof File)) {
      return { data: null, error: 'Image is required.' };
    }

    const imageBuffer = await image.arrayBuffer();
    const imageDataUri = `data:${image.type};base64,${Buffer.from(imageBuffer).toString('base64')}`;

    const result = await identifyCrop({ imageDataUri });

    if (!result.crop || result.crop.toLowerCase() === 'unknown') {
        return { data: null, error: 'Could not identify the crop from the image.' };
    }

    return {
      data: {
        crop: result.crop
      },
      error: null
    };

  } catch (e) {
    console.error(e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
    return { data: null, error: `Failed to identify crop: ${errorMessage}` };
  }
}


export async function detectDiseaseAndSuggest(formData: FormData): Promise<{ data: AgriHealthResult | null; error: string | null }> {
  try {
    const validatedFields = formSchema.safeParse({
      crop: formData.get('crop'),
      availableResources: formData.get('availableResources'),
      image: formData.get('image'),
    });

    if (!validatedFields.success) {
      return { data: null, error: 'Invalid form data provided.' };
    }
    
    // Simulate a delay for image processing and AI call
    await new Promise(resolve => setTimeout(resolve, 2000));

    // ** SIMULATED DISEASE DETECTION **
    // In a real application, this would involve an image classification model.
    // Here, we randomly select a disease from our predefined list.
    const detectedDisease = diseases[Math.floor(Math.random() * diseases.length)];
    
    // Call the GenAI flow for recommendations
    const recommendations = await suggestFertilizersPesticides({
      crop: validatedFields.data.crop,
      diseaseName: detectedDisease.name,
      symptoms: detectedDisease.symptoms,
      availableResources: validatedFields.data.availableResources,
    });

    return { 
      data: {
        diseaseInfo: detectedDisease,
        recommendations: recommendations,
      },
      error: null 
    };

  } catch (e) {
    console.error(e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
    return { data: null, error: `Failed to get suggestions: ${errorMessage}` };
  }
}
