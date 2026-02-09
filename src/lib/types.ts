import type { SuggestFertilizersPesticidesOutput } from '@/ai/flows/suggest-fertilizers-pesticides';

export type DiseaseInfo = {
  name: string;
  symptoms: string;
  possibleCauses: string;
};

export type AgriHealthResult = {
  diseaseInfo: DiseaseInfo;
  recommendations: SuggestFertilizersPesticidesOutput;
};
