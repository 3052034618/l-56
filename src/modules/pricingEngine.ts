import {
  PricingInput,
  PricingResult,
  PriceRange,
  FactorImpact,
  AuthorizationPricing,
  AuthorizationType,
  ProductProfileResult,
  CostAnalysisResult,
  MarketComparisonResult,
  UpdateFrequency,
  CoverageScope,
  UsageRestriction
} from '../types';

const FRESHNESS_VALUES: Record<UpdateFrequency, number> = {
  [UpdateFrequency.REAL_TIME]: 100,
  [UpdateFrequency.DAILY]: 85,
  [UpdateFrequency.WEEKLY]: 70,
  [UpdateFrequency.MONTHLY]: 55,
  [UpdateFrequency.QUARTERLY]: 40,
  [UpdateFrequency.YEARLY]: 25,
  [UpdateFrequency.ONE_TIME]: 15
};

const COVERAGE_VALUES: Record<CoverageScope, number> = {
  [CoverageScope.GLOBAL]: 100,
  [CoverageScope.MULTI_REGION]: 90,
  [CoverageScope.NATIONAL]: 80,
  [CoverageScope.PROVINCIAL]: 60,
  [CoverageScope.CITY]: 45,
  [CoverageScope.DISTRICT]: 30
};

const FLEXIBILITY_VALUES: Record<UsageRestriction, number> = {
  [UsageRestriction.UNLIMITED]: 100,
  [UsageRestriction.NON_COMMERCIAL]: 70,
  [UsageRestriction.INTERNAL_USE]: 60,
  [UsageRestriction.RESEARCH_ONLY]: 50,
  [UsageRestriction.LIMITED_TIMES]: 40
};

const AUTH_LABELS: Record<AuthorizationType, string> = {
  [AuthorizationType.PERMANENT]: '永久授权',
  [AuthorizationType.YEARLY]: '年度授权',
  [AuthorizationType.MONTHLY]: '月度授权',
  [AuthorizationType.QUARTERLY]: '季度授权',
  [AuthorizationType.API_CALL]: 'API调用',
  [AuthorizationType.DATASET]: '数据集下载'
};

const AUTH_UNITS: Record<AuthorizationType, string> = {
  [AuthorizationType.PERMANENT]: '元/永久',
  [AuthorizationType.YEARLY]: '元/年',
  [AuthorizationType.MONTHLY]: '元/月',
  [AuthorizationType.QUARTERLY]: '元/季度',
  [AuthorizationType.API_CALL]: '元/千次',
  [AuthorizationType.DATASET]: '元/次'
};

const AUTH_DESCRIPTIONS: Record<AuthorizationType, string> = {
  [AuthorizationType.PERMANENT]: '一次性购买，永久使用，适合长期稳定的数据需求',
  [AuthorizationType.YEARLY]: '按年订阅，年度更新，适合年度项目使用',
  [AuthorizationType.MONTHLY]: '按月订阅，灵活便捷，适合短期项目或试用',
  [AuthorizationType.QUARTERLY]: '按季度订阅，平衡成本与灵活性',
  [AuthorizationType.API_CALL]: '按调用量计费，即用即付，适合低频访问场景',
  [AuthorizationType.DATASET]: '单次下载数据集，适合一次性数据分析需求'
};

export function calculatePricing(
  input: PricingInput,
  profileResult: ProductProfileResult,
  costResult: CostAnalysisResult,
  marketResult: MarketComparisonResult
): PricingResult {
  const { suggestedPriceRange, factorRanking } = calculateSuggestedPrice(
    input,
    profileResult,
    costResult,
    marketResult
  );

  const discountBoundary = calculateDiscountBoundary(
    input,
    costResult,
    suggestedPriceRange
  );

  const minDealReminder = calculateMinDealReminder(
    costResult,
    suggestedPriceRange,
    input.discountPolicy?.minMargin
  );

  const authorizationPricing = calculateAuthorizationPricing(
    suggestedPriceRange.suggested,
    input.authorizationType
  );

  const { missingItems, sensitiveItemWarnings } = checkMissingSensitiveItems(
    input,
    costResult,
    marketResult
  );

  return {
    suggestedPriceRange,
    factorRanking,
    discountBoundary,
    minDealReminder,
    authorizationPricing,
    missingItems,
    sensitiveItemWarnings
  };
}

function calculateSuggestedPrice(
  input: PricingInput,
  profileResult: ProductProfileResult,
  costResult: CostAnalysisResult,
  marketResult: MarketComparisonResult
): { suggestedPriceRange: PriceRange; factorRanking: FactorImpact[] } {
  const factorImpacts: FactorImpact[] = [];
  const competitors = input.market.competitors || [];

  let basePrice = input.basePrice || 0;

  if (basePrice === 0) {
    if (marketResult.averagePrice > 0) {
      basePrice = marketResult.averagePrice;
    } else if (costResult.minProfitablePrice > 0) {
      basePrice = costResult.minProfitablePrice * 1.3;
    } else {
      basePrice = 10000;
    }
  }

  let currentPrice = basePrice;

  const qualityScore = input.productProfile.qualityScore || 60;
  const avgCompetitorQuality = competitors.length > 0
    ? competitors.reduce((sum, c) => sum + c.qualityScore, 0) / competitors.length
    : 60;
  const qualityDiff = qualityScore - avgCompetitorQuality;
  const qualityAdjustment = 1 + (qualityDiff / 100) * 0.6;
  factorImpacts.push({
    factor: '质量评分',
    impact: Math.round(basePrice * (qualityAdjustment - 1)),
    impactPercent: Math.round((qualityAdjustment - 1) * 100),
    direction: qualityAdjustment >= 1 ? 'positive' : 'negative',
    description: `质量评分 ${qualityScore} 分，竞品平均 ${Math.round(avgCompetitorQuality)} 分，${qualityDiff >= 0 ? '溢价' : '折价'}`
  });
  currentPrice *= qualityAdjustment;

  const freshnessScore = FRESHNESS_VALUES[input.productProfile.updateFrequency || UpdateFrequency.MONTHLY];
  const avgCompetitorFreshness = competitors.length > 0
    ? competitors.reduce((sum, c) => sum + FRESHNESS_VALUES[c.updateFrequency], 0) / competitors.length
    : 55;
  const freshnessDiff = freshnessScore - avgCompetitorFreshness;
  const freshnessAdjustment = 1 + (freshnessDiff / 100) * 0.35;
  factorImpacts.push({
    factor: '更新频率',
    impact: Math.round(basePrice * (freshnessAdjustment - 1)),
    impactPercent: Math.round((freshnessAdjustment - 1) * 100),
    direction: freshnessAdjustment >= 1 ? 'positive' : 'negative',
    description: `更新频率为${getFrequencyLabel(input.productProfile.updateFrequency)}，${freshnessDiff >= 0 ? '快于' : '慢于'}竞品平均`
  });
  currentPrice *= freshnessAdjustment;

  const coverageScore = COVERAGE_VALUES[input.productProfile.coverageArea || CoverageScope.NATIONAL];
  const avgCompetitorCoverage = competitors.length > 0
    ? competitors.reduce((sum, c) => sum + COVERAGE_VALUES[c.coverageArea], 0) / competitors.length
    : 80;
  const coverageDiff = coverageScore - avgCompetitorCoverage;
  const coverageAdjustment = 1 + (coverageDiff / 100) * 0.25;
  factorImpacts.push({
    factor: '覆盖范围',
    impact: Math.round(basePrice * (coverageAdjustment - 1)),
    impactPercent: Math.round((coverageAdjustment - 1) * 100),
    direction: coverageAdjustment >= 1 ? 'positive' : 'negative',
    description: `覆盖范围为${getCoverageLabel(input.productProfile.coverageArea)}，${coverageDiff >= 0 ? '广于' : '窄于'}竞品平均`
  });
  currentPrice *= coverageAdjustment;

  const dataScale = input.productProfile.dataScale || 0;
  const avgCompetitorScale = competitors.length > 0
    ? competitors.reduce((sum, c) => sum + c.dataScale, 0) / competitors.length
    : dataScale;
  let scaleAdjustment = 1;
  if (avgCompetitorScale > 0 && dataScale > 0) {
    const scaleRatio = dataScale / avgCompetitorScale;
    scaleAdjustment = 1 + (scaleRatio - 1) * 0.25;
    scaleAdjustment = Math.max(0.75, Math.min(1.4, scaleAdjustment));
  }
  factorImpacts.push({
    factor: '数据规模',
    impact: Math.round(basePrice * (scaleAdjustment - 1)),
    impactPercent: Math.round((scaleAdjustment - 1) * 100),
    direction: scaleAdjustment >= 1 ? 'positive' : 'negative',
    description: `数据规模 ${formatNumber(dataScale)} 条，${scaleAdjustment >= 1 ? '大于' : '小于'}竞品平均`
  });
  currentPrice *= scaleAdjustment;

  const flexibilityScore = FLEXIBILITY_VALUES[input.productProfile.usageRestriction || UsageRestriction.UNLIMITED];
  const flexibilityAdjustment = 0.7 + (flexibilityScore / 100) * 0.3;
  factorImpacts.push({
    factor: '使用限制',
    impact: Math.round(basePrice * (flexibilityAdjustment - 1)),
    impactPercent: Math.round((flexibilityAdjustment - 1) * 100),
    direction: flexibilityAdjustment >= 1 ? 'positive' : 'negative',
    description: `使用限制为${getRestrictionLabel(input.productProfile.usageRestriction)}，影响定价`
  });
  currentPrice *= flexibilityAdjustment;

  if (competitors.length > 0) {
    const competitionAdjustment = 0.97;
    factorImpacts.push({
      factor: '市场竞争',
      impact: Math.round(basePrice * (competitionAdjustment - 1)),
      impactPercent: Math.round((competitionAdjustment - 1) * 100),
      direction: 'negative',
      description: `市场上有 ${competitors.length} 个竞品，存在一定竞争压力`
    });
    currentPrice *= competitionAdjustment;
  }

  let minPrice = Math.round(currentPrice * 0.85);
  let maxPrice = Math.round(currentPrice * 1.2);
  let suggestedPrice = Math.round(currentPrice);

  if (costResult.minProfitablePrice > 0) {
    const costFloor = costResult.minProfitablePrice;
    if (costFloor > maxPrice) {
      maxPrice = Math.round(costFloor * 1.3);
      minPrice = Math.round(costFloor * 1.05);
      suggestedPrice = Math.round(costFloor * 1.15);
      factorImpacts.push({
        factor: '成本兜底',
        impact: Math.round(suggestedPrice - basePrice),
        impactPercent: Math.round(((suggestedPrice - basePrice) / basePrice) * 100),
        direction: 'positive',
        description: `市场均价低于成本线，已按成本加成调整定价，建议评估市场定位或优化成本结构`
      });
    } else if (costFloor > minPrice) {
      minPrice = Math.round(costFloor * 0.98);
    }
  }

  if (minPrice > maxPrice) {
    const temp = minPrice;
    minPrice = maxPrice;
    maxPrice = temp;
  }

  if (suggestedPrice < minPrice) {
    suggestedPrice = Math.round((minPrice + maxPrice) / 2);
  }
  if (suggestedPrice > maxPrice) {
    suggestedPrice = Math.round((minPrice + maxPrice) / 2);
  }

  factorImpacts.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));

  return {
    suggestedPriceRange: {
      min: minPrice,
      max: maxPrice,
      suggested: suggestedPrice,
      currency: 'CNY'
    },
    factorRanking: factorImpacts
  };
}

function getFrequencyLabel(freq?: UpdateFrequency): string {
  const labels: Record<UpdateFrequency, string> = {
    [UpdateFrequency.REAL_TIME]: '实时',
    [UpdateFrequency.DAILY]: '每日',
    [UpdateFrequency.WEEKLY]: '每周',
    [UpdateFrequency.MONTHLY]: '每月',
    [UpdateFrequency.QUARTERLY]: '每季',
    [UpdateFrequency.YEARLY]: '每年',
    [UpdateFrequency.ONE_TIME]: '一次性'
  };
  return labels[freq || UpdateFrequency.MONTHLY];
}

function getCoverageLabel(coverage?: CoverageScope): string {
  const labels: Record<CoverageScope, string> = {
    [CoverageScope.GLOBAL]: '全球',
    [CoverageScope.MULTI_REGION]: '多区域',
    [CoverageScope.NATIONAL]: '全国',
    [CoverageScope.PROVINCIAL]: '省级',
    [CoverageScope.CITY]: '市级',
    [CoverageScope.DISTRICT]: '区级'
  };
  return labels[coverage || CoverageScope.NATIONAL];
}

function getRestrictionLabel(restriction?: UsageRestriction): string {
  const labels: Record<UsageRestriction, string> = {
    [UsageRestriction.UNLIMITED]: '无限制',
    [UsageRestriction.NON_COMMERCIAL]: '非商用',
    [UsageRestriction.INTERNAL_USE]: '内部使用',
    [UsageRestriction.RESEARCH_ONLY]: '仅供研究',
    [UsageRestriction.LIMITED_TIMES]: '限次使用'
  };
  return labels[restriction || UsageRestriction.UNLIMITED];
}

function formatNumber(num: number): string {
  if (num >= 100000000) return (num / 100000000).toFixed(1) + '亿';
  if (num >= 10000) return (num / 10000).toFixed(1) + '万';
  return num.toLocaleString();
}

function calculateDiscountBoundary(
  input: PricingInput,
  costResult: CostAnalysisResult,
  priceRange: PriceRange
): PricingResult['discountBoundary'] {
  const discountPolicy = input.discountPolicy || {};
  const maxDiscount = discountPolicy.maxDiscount ?? 0.25;
  const minMargin = discountPolicy.minMargin ?? 0.1;

  const minPriceByMargin = costResult.totalCost > 0
    ? costResult.totalCost * (1 + minMargin)
    : priceRange.suggested * (1 - maxDiscount);

  const minPriceByDiscount = priceRange.suggested * (1 - maxDiscount);

  const minPrice = Math.max(minPriceByMargin, minPriceByDiscount);

  const volumeThresholds = [1, 3, 5, 10];
  const volumeDiscounts = volumeThresholds.map(threshold => {
    const baseDiscount = Math.min(maxDiscount * 0.6, threshold * 0.02);
    const discount = Math.min(baseDiscount, maxDiscount);
    return {
      threshold: threshold * 10000,
      discount: Math.round(discount * 100),
      price: Math.round(priceRange.suggested * (1 - discount))
    };
  });

  return {
    maxDiscount: Math.round(maxDiscount * 100),
    minPrice: Math.round(minPrice),
    suggestedMinPrice: Math.round(priceRange.suggested * (1 - maxDiscount * 0.6)),
    volumeDiscounts
  };
}

function calculateMinDealReminder(
  costResult: CostAnalysisResult,
  priceRange: PriceRange,
  minMargin?: number
): PricingResult['minDealReminder'] {
  const margin = minMargin ?? 0.1;
  const costCoverage = priceRange.min > 0 && costResult.totalCost > 0
    ? (priceRange.min / costResult.totalCost) * 100
    : 0;

  const triggered = costResult.totalCost > 0 && costCoverage < (1 + margin) * 100;

  let warning = '';
  if (triggered) {
    warning = `当前最低价仅覆盖成本的 ${Math.round(costCoverage)}%，低于建议最低利润率，请谨慎设定`;
  } else {
    warning = '价格区间在合理范围内，可覆盖成本并保持合理利润';
  }

  return {
    triggered,
    minPrice: costResult.totalCost > 0 ? Math.round(costResult.totalCost * (1 + margin)) : 0,
    costCoverage: Math.round(costCoverage),
    warning
  };
}

function calculateAuthorizationPricing(
  basePrice: number,
  defaultType?: AuthorizationType
): AuthorizationPricing[] {
  const pricing: AuthorizationPricing[] = [];

  const typeMultipliers: Record<AuthorizationType, number> = {
    [AuthorizationType.PERMANENT]: 2.5,
    [AuthorizationType.YEARLY]: 1.0,
    [AuthorizationType.QUARTERLY]: 0.27,
    [AuthorizationType.MONTHLY]: 0.095,
    [AuthorizationType.API_CALL]: 0.008,
    [AuthorizationType.DATASET]: 0.12
  };

  const types = [
    AuthorizationType.PERMANENT,
    AuthorizationType.YEARLY,
    AuthorizationType.MONTHLY,
    AuthorizationType.QUARTERLY,
    AuthorizationType.API_CALL,
    AuthorizationType.DATASET
  ];

  for (const type of types) {
    const price = Math.round(basePrice * typeMultipliers[type]);
    pricing.push({
      type,
      label: AUTH_LABELS[type],
      price,
      unit: AUTH_UNITS[type],
      description: AUTH_DESCRIPTIONS[type]
    });
  }

  return pricing;
}

function checkMissingSensitiveItems(
  input: PricingInput,
  costResult: CostAnalysisResult,
  marketResult: MarketComparisonResult
): { missingItems: string[]; sensitiveItemWarnings: string[] } {
  const missingItems: string[] = [];
  const sensitiveItemWarnings: string[] = [];

  if (!input.productProfile.dataScale) {
    missingItems.push('数据规模');
  }
  if (!input.productProfile.updateFrequency) {
    missingItems.push('更新频率');
  }
  if (!input.productProfile.coverageArea) {
    missingItems.push('覆盖区域');
  }
  if (!input.productProfile.usageRestriction) {
    missingItems.push('使用限制');
  }
  if (input.productProfile.qualityScore === undefined) {
    missingItems.push('质量评分');
  }

  const hasCostData = costResult.totalCost > 0;
  if (!hasCostData) {
    sensitiveItemWarnings.push('未提供成本数据，定价可能无法覆盖成本');
  }

  if (marketResult.competitorCount === 0) {
    sensitiveItemWarnings.push('无竞品数据，市场参考性有限');
  }

  if (hasCostData && costResult.totalCost < 100) {
    sensitiveItemWarnings.push('成本数据较低，请确认是否完整录入');
  }

  if (input.productProfile.dataScale && input.productProfile.dataScale < 100) {
    sensitiveItemWarnings.push('数据规模较小，可能影响产品定价和吸引力');
  }

  return { missingItems, sensitiveItemWarnings };
}
