import {
  PricingInput,
  FullPricingResult,
  ProductProfileInput,
  ProductProfileResult,
  CostInput,
  CostAnalysisResult,
  MarketComparisonInput,
  MarketComparisonResult,
  PricingResult,
  DescriptionResult
} from './types';

import { analyzeProductProfile } from './modules/productProfile';
import { analyzeCost, validateCostInput } from './modules/costAnalysis';
import { compareMarket } from './modules/marketComparison';
import { calculatePricing } from './modules/pricingEngine';
import { generateDescription } from './modules/descriptionGenerator';

export class DataPricingHelper {
  private static instance: DataPricingHelper;

  private constructor() {}

  public static getInstance(): DataPricingHelper {
    if (!DataPricingHelper.instance) {
      DataPricingHelper.instance = new DataPricingHelper();
    }
    return DataPricingHelper.instance;
  }

  public analyzeProductProfile(input: ProductProfileInput): ProductProfileResult {
    return analyzeProductProfile(input);
  }

  public analyzeCost(input: CostInput): CostAnalysisResult {
    return analyzeCost(input);
  }

  public validateCostInput(input: CostInput): ReturnType<typeof validateCostInput> {
    return validateCostInput(input);
  }

  public compareMarket(
    input: MarketComparisonInput,
    productProfile?: ProductProfileInput
  ): MarketComparisonResult {
    return compareMarket(input, productProfile);
  }

  public calculatePricing(
    input: PricingInput,
    profileResult?: ProductProfileResult,
    costResult?: CostAnalysisResult,
    marketResult?: MarketComparisonResult
  ): PricingResult {
    const profile = profileResult || analyzeProductProfile(input.productProfile);
    const cost = costResult || analyzeCost(input.cost);
    const market = marketResult || compareMarket(input.market, input.productProfile);

    return calculatePricing(input, profile, cost, market);
  }

  public generateDescription(
    profileInput: ProductProfileInput,
    profileResult: ProductProfileResult,
    costResult: CostAnalysisResult,
    marketResult: MarketComparisonResult,
    pricingResult: PricingResult
  ): DescriptionResult {
    return generateDescription(profileInput, profileResult, costResult, marketResult, pricingResult);
  }

  public fullPricingAnalysis(input: PricingInput): FullPricingResult {
    const profile = analyzeProductProfile(input.productProfile);
    const cost = analyzeCost(input.cost);
    const market = compareMarket(input.market, input.productProfile);
    const pricing = calculatePricing(input, profile, cost, market);
    const description = generateDescription(input.productProfile, profile, cost, market, pricing);

    const warnings: string[] = [];
    const missingFields: string[] = [];

    const costValidation = validateCostInput(input.cost);
    warnings.push(...costValidation.warnings);

    if (!input.productProfile.dataScale) {
      missingFields.push('dataScale');
    }
    if (!input.productProfile.updateFrequency) {
      missingFields.push('updateFrequency');
    }
    if (!input.productProfile.coverageArea) {
      missingFields.push('coverageArea');
    }
    if (!input.productProfile.usageRestriction) {
      missingFields.push('usageRestriction');
    }
    if (input.productProfile.qualityScore === undefined) {
      missingFields.push('qualityScore');
    }
    if (!input.cost.collectionCost && !input.cost.maintenanceCost) {
      warnings.push('缺少成本数据，建议补充采集成本和维护成本');
    }
    if (!input.market.competitors || input.market.competitors.length === 0) {
      warnings.push('缺少竞品数据，市场参考性有限');
    }

    return {
      profile,
      costAnalysis: cost,
      marketComparison: market,
      pricing,
      description,
      warnings,
      missingFields
    };
  }
}

export { analyzeProductProfile } from './modules/productProfile';
export { analyzeCost, validateCostInput } from './modules/costAnalysis';
export { compareMarket } from './modules/marketComparison';
export { calculatePricing } from './modules/pricingEngine';
export { generateDescription } from './modules/descriptionGenerator';

export * from './types';

export default DataPricingHelper;
