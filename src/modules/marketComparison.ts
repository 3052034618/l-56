import {
  MarketComparisonInput,
  MarketComparisonResult,
  CompetitorProduct,
  ProductProfileInput,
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

const WEIGHTS = {
  quality: 0.35,
  freshness: 0.25,
  coverage: 0.20,
  scale: 0.15,
  flexibility: 0.05
};

export function compareMarket(
  input: MarketComparisonInput,
  productProfile?: ProductProfileInput
): MarketComparisonResult {
  const competitors = input.competitors || [];

  let averagePrice = input.averagePrice || 0;
  let minPrice = input.priceRange?.min || 0;
  let maxPrice = input.priceRange?.max || 0;
  let medianPrice = 0;

  if (competitors.length > 0) {
    const prices = competitors.map(c => c.price).sort((a, b) => a - b);
    averagePrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    minPrice = Math.min(...prices);
    maxPrice = Math.max(...prices);
    medianPrice = prices[Math.floor(prices.length / 2)];
  }

  const priceRange = { min: minPrice, max: maxPrice };

  const { productValueScore, avgCompetitorValueScore, valuePosition, valuePercentile } =
    calculateProductValuePosition(productProfile, competitors);

  const competitivenessScore = calculateCompetitivenessScore(
    productValueScore,
    avgCompetitorValueScore,
    competitors.length
  );

  const topCompetitors = analyzeTopCompetitors(competitors, productProfile);

  const marketTrend = analyzeMarketTrend(competitors, input);

  return {
    competitorCount: competitors.length,
    averagePrice: Math.round(averagePrice),
    medianPrice: Math.round(medianPrice),
    priceRange: {
      min: Math.round(minPrice),
      max: Math.round(maxPrice)
    },
    marketPosition: valuePosition,
    pricePositionPercentile: Math.round(valuePercentile),
    competitivenessScore: Math.round(competitivenessScore),
    topCompetitors,
    marketTrend
  };
}

function calculateProductValuePosition(
  productProfile?: ProductProfileInput,
  competitors: CompetitorProduct[] = []
): {
  productValueScore: number;
  avgCompetitorValueScore: number;
  valuePosition: 'low' | 'mid_low' | 'mid' | 'mid_high' | 'high';
  valuePercentile: number;
} {
  let productValueScore = 60;
  let avgCompetitorValueScore = 60;

  if (productProfile && competitors.length > 0) {
    const ourQuality = productProfile.qualityScore || 60;
    const ourFreshness = FRESHNESS_VALUES[productProfile.updateFrequency || UpdateFrequency.MONTHLY];
    const ourCoverage = COVERAGE_VALUES[productProfile.coverageArea || CoverageScope.NATIONAL];
    const ourFlexibility = FLEXIBILITY_VALUES[productProfile.usageRestriction || UsageRestriction.UNLIMITED];
    const ourScale = getScaleScore(productProfile.dataScale || 0);

    productValueScore =
      ourQuality * WEIGHTS.quality +
      ourFreshness * WEIGHTS.freshness +
      ourCoverage * WEIGHTS.coverage +
      ourScale * WEIGHTS.scale +
      ourFlexibility * WEIGHTS.flexibility;

    const competitorScores = competitors.map(c => {
      const compFreshness = FRESHNESS_VALUES[c.updateFrequency];
      const compCoverage = COVERAGE_VALUES[c.coverageArea];
      const compScale = getScaleScore(c.dataScale);
      return (
        c.qualityScore * WEIGHTS.quality +
        compFreshness * WEIGHTS.freshness +
        compCoverage * WEIGHTS.coverage +
        compScale * WEIGHTS.scale +
        100 * WEIGHTS.flexibility
      );
    });

    avgCompetitorValueScore =
      competitorScores.reduce((a, b) => a + b, 0) / competitorScores.length;

    const allScores = [...competitorScores, productValueScore].sort((a, b) => a - b);
    const ourIndex = allScores.indexOf(productValueScore);
    const valuePercentile = (ourIndex / (allScores.length - 1)) * 100;

    const valuePosition = getPositionFromPercentile(valuePercentile);

    return {
      productValueScore,
      avgCompetitorValueScore,
      valuePosition,
      valuePercentile
    };
  }

  return {
    productValueScore,
    avgCompetitorValueScore,
    valuePosition: 'mid',
    valuePercentile: 50
  };
}

function getScaleScore(dataScale: number): number {
  if (dataScale <= 0) return 20;
  const logScale = Math.log10(dataScale);
  const score = Math.min(100, Math.max(20, logScale * 10));
  return score;
}

function getPositionFromPercentile(
  percentile: number
): 'low' | 'mid_low' | 'mid' | 'mid_high' | 'high' {
  if (percentile <= 20) return 'low';
  if (percentile <= 40) return 'mid_low';
  if (percentile <= 60) return 'mid';
  if (percentile <= 80) return 'mid_high';
  return 'high';
}

function calculateCompetitivenessScore(
  productValueScore: number,
  avgCompetitorValueScore: number,
  competitorCount: number
): number {
  let score = 60;

  if (avgCompetitorValueScore > 0) {
    const valueRatio = productValueScore / avgCompetitorValueScore;
    if (valueRatio >= 1.2) {
      score += 25;
    } else if (valueRatio >= 1.1) {
      score += 15;
    } else if (valueRatio >= 1.0) {
      score += 5;
    } else if (valueRatio >= 0.9) {
      score -= 5;
    } else if (valueRatio >= 0.8) {
      score -= 15;
    } else {
      score -= 25;
    }
  }

  if (competitorCount > 0) {
    if (competitorCount >= 10) {
      score -= 10;
    } else if (competitorCount >= 5) {
      score -= 5;
    } else if (competitorCount <= 2) {
      score += 5;
    }
  } else {
    score += 10;
  }

  return Math.max(0, Math.min(100, score));
}

function analyzeTopCompetitors(
  competitors: CompetitorProduct[],
  productProfile?: ProductProfileInput
): MarketComparisonResult['topCompetitors'] {
  if (competitors.length === 0) return [];

  const sorted = [...competitors].sort((a, b) => b.qualityScore - a.qualityScore);
  const top = sorted.slice(0, 3);

  return top.map(competitor => {
    const advantages: string[] = [];
    const gaps: string[] = [];

    if (productProfile) {
      const ourQuality = productProfile.qualityScore || 60;
      if (ourQuality > competitor.qualityScore) {
        advantages.push('数据质量更高');
      } else if (ourQuality < competitor.qualityScore) {
        gaps.push('数据质量有待提升');
      }

      const ourFreshness = FRESHNESS_VALUES[productProfile.updateFrequency || UpdateFrequency.MONTHLY];
      const compFreshness = FRESHNESS_VALUES[competitor.updateFrequency];
      if (ourFreshness > compFreshness) {
        advantages.push('更新频率更快');
      } else if (ourFreshness < compFreshness) {
        gaps.push('更新频率较慢');
      }

      const ourCoverage = COVERAGE_VALUES[productProfile.coverageArea || CoverageScope.NATIONAL];
      const compCoverage = COVERAGE_VALUES[competitor.coverageArea];
      if (ourCoverage > compCoverage) {
        advantages.push('覆盖范围更广');
      } else if (ourCoverage < compCoverage) {
        gaps.push('覆盖范围较窄');
      }

      const ourScale = getScaleScore(productProfile.dataScale || 0);
      const compScale = getScaleScore(competitor.dataScale);
      if (ourScale > compScale) {
        advantages.push('数据规模更大');
      } else if (ourScale < compScale) {
        gaps.push('数据规模较小');
      }
    }

    if (advantages.length === 0) {
      advantages.push('暂无明显优势');
    }
    if (gaps.length === 0) {
      gaps.push('无明显差距');
    }

    return {
      name: competitor.name,
      price: competitor.price,
      advantages,
      gaps
    };
  });
}

function analyzeMarketTrend(
  competitors: CompetitorProduct[],
  input: MarketComparisonInput
): 'rising' | 'stable' | 'declining' {
  if (competitors.length < 3) {
    return 'stable';
  }

  const prices = competitors.map(c => c.price).sort((a, b) => a - b);
  const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
  const medianPrice = prices[Math.floor(prices.length / 2)];

  if (avgPrice > medianPrice * 1.08) {
    return 'rising';
  } else if (avgPrice < medianPrice * 0.92) {
    return 'declining';
  }

  return 'stable';
}
