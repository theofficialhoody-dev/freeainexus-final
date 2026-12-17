export type ToolCategory =
  | 'Coding & Agents'
  | 'Open Source & Dev'
  | 'Chat & Research'
  | 'Image & Video'
  | 'Music & Audio';

export type FilterCategory =
  | 'All (Trending)'
  | '⚡ $0 Recipes'
  | ToolCategory;

export type LiveStatus = 'green' | 'yellow';

export interface RadarModel {
  id: string;
  name: string;
  category: ToolCategory;
  purpose: string;
  freeReality: string;
  status: LiveStatus;
  statusText: string;
  url: string;
  actionType: 'copy-setup' | 'share-status';
  starterPrompt: string;
  setupSnippet: string;
  keywords: string[];
  noSignup?: boolean;
  affiliateUrl?: string;
}

export interface PaywallAlert {
  id: string;
  headline: string;
  targetToolName: string;
}

export interface RadarDataset {
  brandName: string;
  tagline: string;
  lastChecked: string;
  paywallAlerts: PaywallAlert[];
  models: RadarModel[];
}

export interface RecipeStep {
  stepNumber: 1 | 2 | 3;
  toolName: string;
  role: string;
  url: string;
  prompt: string;
  freeNote: string;
}

export interface ZeroCostRecipe {
  id: string;
  title: string;
  badge: string;
  summary: string;
  steps: [RecipeStep, RecipeStep, RecipeStep];
}
