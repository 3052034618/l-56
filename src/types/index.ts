export enum UpdateFrequency {
  REAL_TIME = 'real_time',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  YEARLY = 'yearly',
  ONE_TIME = 'one_time'
}

export enum CoverageScope {
  NATIONAL = 'national',
  PROVINCIAL = 'provincial',
  CITY = 'city',
  DISTRICT = 'district',
  MULTI_REGION = 'multi_region',
  GLOBAL = 'global'
}

export enum UsageRestriction {
  UNLIMITED = 'unlimited',
  NON_COMMERCIAL = 'non_commercial',
  INTERNAL_USE = 'internal_use',
  RESEARCH_ONLY = 'research_only',
  LIMITED_TIMES = 'limited_times'
}

export enum AuthorizationType {
  PERMANENT = 'permanent',
  YEARLY = 'yearly',
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  API_CALL = 'api_call',
  DATASET = 'dataset'
}

export enum DataScaleLevel {
  SMALL = 'small',
  MEDIUM = 'medium',
  LARGE = 'large',
  MASSIVE = 'massive'
}

export interface ProductProfileInput {
  dataScale?: number;
  updateFrequency?: UpdateFrequency;
  coverageArea?: CoverageScope;
  usageRestriction?: UsageRestriction;
  qualityScore?: number;
  dataCategory?: string;
  dataFields?: number;
  description?: string;
}

export interface ProductProfileResult {
  scaleLevel: DataScaleLevel;
  scaleDescription: string;
  freshnessScore: number;
  coverageScore: number;
  flexibilityScore: number;
  qualityScore: number;
  overallScore: number;
  level: 'basic' | 'standard' | 'premium' | 'luxury';
  tags: string[];
  highlights: string[];
}

export interface CostInput {
  collectionCost?: number;
  processingCost?: number;
  storageCost?: number;
  maintenanceCost?: number;
  otherCosts?: number;
  expectedRoi?: number;
  expectedLifecycleMonths?: number;
}

export interface CostAnalysisResult {
  totalFixedCost: number;
  totalVariableCost: number;
  totalCost: number;
  monthlyCost: number;
  costPerUnit: number;
  costBreakdown: {
    collection: number;
    processing: number;
    storage: number;
    maintenance: number;
    other: number;
  };
  costBreakdownPercent: {
    collection: number;
    processing: number;
    storage: number;
    maintenance: number;
    other: number;
  };
  minProfitablePrice: number;
  expectedProfitMargin: number;
}

export interface CompetitorProduct {
  name: string;
  price: number;
  dataScale: number;
  qualityScore: number;
  updateFrequency: UpdateFrequency;
  coverageArea: CoverageScope;
  authorizationType: AuthorizationType;
}

export interface MarketComparisonInput {
  competitors?: CompetitorProduct[];
  category?: string;
  region?: string;
  averagePrice?: number;
  priceRange?: {
    min: number;
    max: number;
  };
}

export interface MarketComparisonResult {
  competitorCount: number;
  averagePrice: number;
  medianPrice: number;
  priceRange: {
    min: number;
    max: number;
  };
  marketPosition: 'low' | 'mid_low' | 'mid' | 'mid_high' | 'high';
  pricePositionPercentile: number;
  competitivenessScore: number;
  topCompetitors: Array<{
    name: string;
    price: number;
    advantages: string[];
    gaps: string[];
  }>;
  marketTrend: 'rising' | 'stable' | 'declining';
}

export interface PricingInput {
  productProfile: ProductProfileInput;
  cost: CostInput;
  market: MarketComparisonInput;
  basePrice?: number;
  authorizationPeriod?: number;
  authorizationType?: AuthorizationType;
  discountPolicy?: {
    volumeThreshold?: number;
    volumeDiscount?: number;
    maxDiscount?: number;
    minMargin?: number;
  };
}

export interface PriceRange {
  min: number;
  max: number;
  suggested: number;
  currency: string;
}

export interface FactorImpact {
  factor: string;
  impact: number;
  impactPercent: number;
  direction: 'positive' | 'negative';
  description: string;
}

export interface AuthorizationPricing {
  type: AuthorizationType;
  label: string;
  price: number;
  unit: string;
  description: string;
}

export interface PricingResult {
  suggestedPriceRange: PriceRange;
  factorRanking: FactorImpact[];
  discountBoundary: {
    maxDiscount: number;
    minPrice: number;
    suggestedMinPrice: number;
    volumeDiscounts: Array<{
      threshold: number;
      discount: number;
      price: number;
    }>;
  };
  minDealReminder: {
    triggered: boolean;
    minPrice: number;
    costCoverage: number;
    warning: string;
  };
  authorizationPricing: AuthorizationPricing[];
  missingItems: string[];
  sensitiveItemWarnings: string[];
}

export interface DescriptionResult {
  title: string;
  summary: string;
  priceExplanation: string;
  valueProposition: string[];
  costBreakdown: string;
  marketPosition: string;
  faq: Array<{
    question: string;
    answer: string;
  }>;
  disclaimer: string;
}

export interface FullPricingResult {
  profile: ProductProfileResult;
  costAnalysis: CostAnalysisResult;
  marketComparison: MarketComparisonResult;
  pricing: PricingResult;
  description: DescriptionResult;
  warnings: string[];
  missingFields: string[];
}
