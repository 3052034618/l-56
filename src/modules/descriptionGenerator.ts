import {
  DescriptionResult,
  ProductProfileResult,
  CostAnalysisResult,
  MarketComparisonResult,
  PricingResult,
  ProductProfileInput
} from '../types';

export function generateDescription(
  profileInput: ProductProfileInput,
  profileResult: ProductProfileResult,
  costResult: CostAnalysisResult,
  marketResult: MarketComparisonResult,
  pricingResult: PricingResult
): DescriptionResult {
  const title = generateTitle(profileInput, profileResult);
  const summary = generateSummary(profileResult, pricingResult);
  const priceExplanation = generatePriceExplanation(pricingResult, profileResult);
  const valueProposition = generateValueProposition(profileResult, costResult);
  const costBreakdown = generateCostBreakdown(costResult);
  const marketPosition = generateMarketPosition(marketResult);
  const faq = generateFAQ(pricingResult, costResult, marketResult);
  const disclaimer = generateDisclaimer();

  return {
    title,
    summary,
    priceExplanation,
    valueProposition,
    costBreakdown,
    marketPosition,
    faq,
    disclaimer
  };
}

function generateTitle(
  profileInput: ProductProfileInput,
  profileResult: ProductProfileResult
): string {
  const levelLabels = {
    basic: '基础版',
    standard: '标准版',
    premium: '高级版',
    luxury: '尊享版'
  };

  const category = profileInput.dataCategory || '数据产品';
  const level = levelLabels[profileResult.level];

  return `${category}${level}定价方案`;
}

function generateSummary(
  profileResult: ProductProfileResult,
  pricingResult: PricingResult
): string {
  const { suggestedPriceRange } = pricingResult;
  const scaleDesc = profileResult.scaleDescription;
  const tags = profileResult.tags.slice(0, 3).join('、');

  return `本产品综合评分 ${profileResult.overallScore} 分，${scaleDesc}，建议定价区间为 ¥${suggestedPriceRange.min.toLocaleString()} ~ ¥${suggestedPriceRange.max.toLocaleString()}，推荐价 ¥${suggestedPriceRange.suggested.toLocaleString()}。产品具有${tags}等特点，适合各类企业数据应用场景。`;
}

function generatePriceExplanation(
  pricingResult: PricingResult,
  profileResult: ProductProfileResult
): string {
  const { factorRanking, suggestedPriceRange } = pricingResult;
  const topFactors = factorRanking.slice(0, 3);

  let explanation = `基于产品综合评估，建议价格区间为 ¥${suggestedPriceRange.min.toLocaleString()} 至 ¥${suggestedPriceRange.max.toLocaleString()}。`;
  explanation += `主要定价影响因素包括：`;

  const factorDescs = topFactors.map(factor => {
    const direction = factor.direction === 'positive' ? '正向' : '负向';
    return `${factor.factor}（${direction}影响约 ${Math.abs(factor.impactPercent)}%）`;
  });

  explanation += factorDescs.join('、') + '。';
  explanation += `运营人员可根据实际市场情况和销售策略，在建议区间内灵活调整定价。`;

  return explanation;
}

function generateValueProposition(
  profileResult: ProductProfileResult,
  costResult: CostAnalysisResult
): string[] {
  const propositions: string[] = [];

  if (profileResult.qualityScore >= 80) {
    propositions.push('高品质数据来源，经过多重清洗校验，确保数据准确性和可靠性');
  }

  if (profileResult.freshnessScore >= 70) {
    propositions.push('及时的数据更新机制，保障数据时效性，为决策提供最新依据');
  }

  if (profileResult.coverageScore >= 70) {
    propositions.push('广泛的数据覆盖范围，全面满足业务分析需求');
  }

  if (profileResult.flexibilityScore >= 70) {
    propositions.push('灵活的数据授权方式，支持多种商业应用场景');
  }

  if (costResult.totalCost > 0) {
    propositions.push(`专业的数据采集与加工团队，累计投入成本约 ¥${costResult.totalCost.toLocaleString()}，数据价值有保障`);
  }

  if (propositions.length === 0) {
    propositions.push('标准化数据产品，满足基础业务需求');
    propositions.push('稳定的数据服务，可靠的数据供应');
  }

  return propositions;
}

function generateCostBreakdown(costResult: CostAnalysisResult): string {
  if (costResult.totalCost === 0) {
    return '暂无成本数据录入，建议补充成本信息以获得更精准的定价参考。';
  }

  const breakdown = costResult.costBreakdownPercent;
  const parts: string[] = [];

  if (breakdown.collection > 0) {
    parts.push(`数据采集占 ${breakdown.collection}%`);
  }
  if (breakdown.processing > 0) {
    parts.push(`加工整理占 ${breakdown.processing}%`);
  }
  if (breakdown.storage > 0) {
    parts.push(`存储运维占 ${breakdown.storage}%`);
  }
  if (breakdown.maintenance > 0) {
    parts.push(`持续维护占 ${breakdown.maintenance}%`);
  }
  if (breakdown.other > 0) {
    parts.push(`其他成本占 ${breakdown.other}%`);
  }

  return `总成本约 ¥${costResult.totalCost.toLocaleString()}，其中${parts.join('、')}。预期利润率约 ${costResult.expectedProfitMargin}%。`;
}

function generateMarketPosition(marketResult: MarketComparisonResult): string {
  if (marketResult.competitorCount === 0) {
    return '当前市场暂无直接竞品数据，该产品可能具有独特的市场定位，建议结合产品特色制定差异化定价策略。';
  }

  const positionLabels = {
    low: '基础型',
    mid_low: '中低端',
    mid: '中端',
    mid_high: '中高端',
    high: '高端'
  };

  const trendLabels = {
    rising: '市场价格呈上涨趋势',
    stable: '市场价格保持稳定',
    declining: '市场价格呈下降趋势'
  };

  return `目前市场上共有 ${marketResult.competitorCount} 个同类产品，平均价格约 ¥${marketResult.averagePrice.toLocaleString()}，价格区间为 ¥${marketResult.priceRange.min.toLocaleString()} ~ ¥${marketResult.priceRange.max.toLocaleString()}。本产品综合价值处于市场${positionLabels[marketResult.marketPosition]}水平（价值百分位 ${marketResult.pricePositionPercentile}%）。${trendLabels[marketResult.marketTrend]}。产品竞争力评分为 ${marketResult.competitivenessScore} 分。`;
}

function generateFAQ(
  pricingResult: PricingResult,
  costResult: CostAnalysisResult,
  marketResult: MarketComparisonResult
): Array<{ question: string; answer: string }> {
  const faq: Array<{ question: string; answer: string }> = [];

  faq.push({
    question: '价格区间是如何计算的？',
    answer: `建议价格区间综合考虑了产品质量、数据规模、更新频率、使用限制等多维因素，同时参考了成本结构和市场行情，确保定价既具竞争力又能保证合理利润。`
  });

  faq.push({
    question: '最低可以卖到什么价格？',
    answer: `根据成本测算，最低建议成交价为 ¥${pricingResult.discountBoundary.minPrice.toLocaleString()}，此时可保持基本利润率。实际成交价格需结合销售策略和客户价值综合考量。`
  });

  faq.push({
    question: '有哪些授权方式可选？',
    answer: `支持永久授权、年度授权、月度授权、API调用等多种授权方式，可根据客户需求灵活选择。不同授权方式的价格差异较大，详情请参考授权报价表。`
  });

  if (marketResult.competitorCount > 0) {
    faq.push({
      question: '与同类产品相比有什么优势？',
      answer: `本产品在市场上具有一定的竞争力，具体优劣势需结合产品特性进行分析。建议重点突出数据质量、更新频率、覆盖范围等方面的差异化优势。`
    });
  }

  faq.push({
    question: '大批量采购有优惠吗？',
    answer: `支持阶梯式批量折扣，采购量越大折扣力度越大。具体折扣比例可根据实际采购量进行协商，最大折扣不超过 ${pricingResult.discountBoundary.maxDiscount}%。`
  });

  return faq;
}

function generateDisclaimer(): string {
  return '以上定价建议仅供参考，实际定价请结合产品具体情况、市场环境、销售策略等因素综合确定。本工具不构成任何定价承诺或担保，最终定价决定权归产品运营方所有。';
}
