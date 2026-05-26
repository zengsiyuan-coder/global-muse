export interface GenderPrompt {
  face: string;
  outfit: string;
}

export interface CountryFeature {
  male: GenderPrompt;
  female: GenderPrompt;
}

export const COUNTRY_FEATURES: Record<string, CountryFeature> = {};
