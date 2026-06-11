import {
  ProductProfileInput,
  ProductProfileResult,
  DataScaleLevel,
  UpdateFrequency,
  CoverageScope,
  UsageRestriction
} from '../types';

const SCALE_THRESHOLDS = {
  [DataScaleLevel.SMALL]: { max: 10000, label: '小规模', desc: '万级以下数据量，适合小型应用场景' },
  [DataScaleLevel.MEDIUM]: { max: 1000000, label: '中规模', desc: '十万至百万级数据量，适用于中型企业应用' },
  [DataScaleLevel.LARGE]: { max: 100000000, label: '大规模', desc: '千万至亿级数据量，覆盖广泛应用场景' },
  [DataScaleLevel.MASSIVE]: { max: Infinity, label: '超大规模', desc: '十亿级以上海量数据，具有极高商业价值' }
};

const FRESHNESS_SCORES: Record<UpdateFrequency, number> = {
  [UpdateFrequency.REAL_TIME]: 100,
  [UpdateFrequency.DAILY]: 85,
  [UpdateFrequency.WEEKLY]: 70,
  [UpdateFrequency.MONTHLY]: 55,
  [UpdateFrequency.QUARTERLY]: 40,
  [UpdateFrequency.YEARLY]: 25,
  [UpdateFrequency.ONE_TIME]: 15
};

const COVERAGE_SCORES: Record<CoverageScope, number> = {
  [CoverageScope.GLOBAL]: 100,
  [CoverageScope.MULTI_REGION]: 90,
  [CoverageScope.NATIONAL]: 80,
  [CoverageScope.PROVINCIAL]: 60,
  [CoverageScope.CITY]: 45,
  [CoverageScope.DISTRICT]: 30
};

const FLEXIBILITY_SCORES: Record<UsageRestriction, number> = {
  [UsageRestriction.UNLIMITED]: 100,
  [UsageRestriction.NON_COMMERCIAL]: 70,
  [UsageRestriction.INTERNAL_USE]: 60,
  [UsageRestriction.RESEARCH_ONLY]: 50,
  [UsageRestriction.LIMITED_TIMES]: 40
};

const WEIGHTS = {
  scale: 0.25,
  freshness: 0.20,
  coverage: 0.20,
  flexibility: 0.15,
  quality: 0.20
};

export function analyzeProductProfile(input: ProductProfileInput): ProductProfileResult {
  const scaleLevel = getScaleLevel(input.dataScale || 0);
  const scaleScore = getScaleScore(input.dataScale || 0);
  const freshnessScore = FRESHNESS_SCORES[input.updateFrequency || UpdateFrequency.MONTHLY];
  const coverageScore = COVERAGE_SCORES[input.coverageArea || CoverageScope.NATIONAL];
  const flexibilityScore = FLEXIBILITY_SCORES[input.usageRestriction || UsageRestriction.UNLIMITED];
  const qualityScore = input.qualityScore ?? 60;

  const overallScore = Math.round(
    scaleScore * WEIGHTS.scale +
    freshnessScore * WEIGHTS.freshness +
    coverageScore * WEIGHTS.coverage +
    flexibilityScore * WEIGHTS.flexibility +
    qualityScore * WEIGHTS.quality
  );

  const level = getLevel(overallScore);
  const tags = generateTags(input, scaleLevel, overallScore);
  const highlights = generateHighlights(input, scaleScore, freshnessScore, coverageScore, qualityScore);

  return {
    scaleLevel,
    scaleDescription: SCALE_THRESHOLDS[scaleLevel].desc,
    freshnessScore,
    coverageScore,
    flexibilityScore,
    qualityScore: Math.round(qualityScore),
    overallScore,
    level,
    tags,
    highlights
  };
}

function getScaleLevel(dataScale: number): DataScaleLevel {
  if (dataScale <= SCALE_THRESHOLDS[DataScaleLevel.SMALL].max) return DataScaleLevel.SMALL;
  if (dataScale <= SCALE_THRESHOLDS[DataScaleLevel.MEDIUM].max) return DataScaleLevel.MEDIUM;
  if (dataScale <= SCALE_THRESHOLDS[DataScaleLevel.LARGE].max) return DataScaleLevel.LARGE;
  return DataScaleLevel.MASSIVE;
}

function getScaleScore(dataScale: number): number {
  if (dataScale <= 0) return 10;
  const logScale = Math.log10(dataScale);
  const score = Math.min(100, Math.max(10, logScale * 12));
  return Math.round(score);
}

function getLevel(score: number): 'basic' | 'standard' | 'premium' | 'luxury' {
  if (score >= 85) return 'luxury';
  if (score >= 70) return 'premium';
  if (score >= 50) return 'standard';
  return 'basic';
}

function generateTags(
  input: ProductProfileInput,
  scaleLevel: DataScaleLevel,
  overallScore: number
): string[] {
  const tags: string[] = [];

  tags.push(SCALE_THRESHOLDS[scaleLevel].label);

  if (input.updateFrequency === UpdateFrequency.REAL_TIME) {
    tags.push('实时更新');
  } else if (input.updateFrequency === UpdateFrequency.DAILY) {
    tags.push('每日更新');
  }

  if (input.coverageArea === CoverageScope.NATIONAL) {
    tags.push('全国覆盖');
  } else if (input.coverageArea === CoverageScope.GLOBAL) {
    tags.push('全球覆盖');
  }

  if (input.qualityScore && input.qualityScore >= 80) {
    tags.push('高品质');
  }

  if (input.usageRestriction === UsageRestriction.UNLIMITED) {
    tags.push('无使用限制');
  }

  if (overallScore >= 80) {
    tags.push('高价值');
  }

  if (input.dataFields && input.dataFields >= 20) {
    tags.push('多维度');
  }

  return tags;
}

function generateHighlights(
  input: ProductProfileInput,
  scaleScore: number,
  freshnessScore: number,
  coverageScore: number,
  qualityScore: number
): string[] {
  const highlights: string[] = [];

  if (scaleScore >= 70) {
    highlights.push('数据规模庞大，覆盖面广');
  }
  if (freshnessScore >= 70) {
    highlights.push('数据更新及时，时效性强');
  }
  if (coverageScore >= 70) {
    highlights.push('覆盖范围广泛，数据全面');
  }
  if (qualityScore >= 80) {
    highlights.push('数据质量优秀，经过严格清洗');
  }
  if (input.usageRestriction === UsageRestriction.UNLIMITED) {
    highlights.push('使用方式灵活，无额外限制');
  }

  if (highlights.length === 0) {
    highlights.push('基础数据服务，满足常规需求');
  }

  return highlights;
}
