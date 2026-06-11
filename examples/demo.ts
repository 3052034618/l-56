import {
  DataPricingHelper,
  UpdateFrequency,
  CoverageScope,
  UsageRestriction,
  AuthorizationType,
  PricingInput
} from '../src';

function runDemo() {
  console.log('='.repeat(60));
  console.log('数据要素定价辅助类库 - 使用示例');
  console.log('='.repeat(60));

  const helper = DataPricingHelper.getInstance();

  const input: PricingInput = {
    productProfile: {
      dataScale: 5000000,
      updateFrequency: UpdateFrequency.DAILY,
      coverageArea: CoverageScope.NATIONAL,
      usageRestriction: UsageRestriction.UNLIMITED,
      qualityScore: 85,
      dataCategory: '企业工商数据',
      dataFields: 35,
      description: '全国企业工商登记信息数据，包含基本工商信息、经营状态等'
    },
    cost: {
      collectionCost: 30000,
      processingCost: 20000,
      storageCost: 8000,
      maintenanceCost: 12000,
      otherCosts: 5000,
      expectedRoi: 0.4,
      expectedLifecycleMonths: 12
    },
    market: {
      competitors: [
        {
          name: '竞品A - 企查查',
          price: 120000,
          dataScale: 8000000,
          qualityScore: 90,
          updateFrequency: UpdateFrequency.DAILY,
          coverageArea: CoverageScope.NATIONAL,
          authorizationType: AuthorizationType.YEARLY
        },
        {
          name: '竞品B - 天眼查',
          price: 150000,
          dataScale: 10000000,
          qualityScore: 92,
          updateFrequency: UpdateFrequency.REAL_TIME,
          coverageArea: CoverageScope.NATIONAL,
          authorizationType: AuthorizationType.YEARLY
        },
        {
          name: '竞品C - 启信宝',
          price: 95000,
          dataScale: 6000000,
          qualityScore: 80,
          updateFrequency: UpdateFrequency.WEEKLY,
          coverageArea: CoverageScope.NATIONAL,
          authorizationType: AuthorizationType.YEARLY
        }
      ],
      category: '企业数据'
    },
    authorizationPeriod: 12,
    authorizationType: AuthorizationType.YEARLY,
    discountPolicy: {
      maxDiscount: 0.3,
      minMargin: 0.15
    }
  };

  console.log('\n【一、产品画像分析】');
  console.log('-'.repeat(60));
  const profile = helper.analyzeProductProfile(input.productProfile);
  console.log('数据规模等级:', profile.scaleLevel);
  console.log('综合评分:', profile.overallScore, '分');
  console.log('产品等级:', profile.level);
  console.log('标签:', profile.tags.join('、'));
  console.log('亮点:', profile.highlights.join('；'));
  console.log('新鲜度评分:', profile.freshnessScore);
  console.log('覆盖度评分:', profile.coverageScore);
  console.log('灵活度评分:', profile.flexibilityScore);

  console.log('\n【二、成本分析】');
  console.log('-'.repeat(60));
  const cost = helper.analyzeCost(input.cost);
  console.log('总成本: ¥', cost.totalCost.toLocaleString());
  console.log('固定成本: ¥', cost.totalFixedCost.toLocaleString());
  console.log('可变成本: ¥', cost.totalVariableCost.toLocaleString());
  console.log('月均成本: ¥', cost.monthlyCost.toLocaleString());
  console.log('最低盈利价: ¥', cost.minProfitablePrice.toLocaleString());
  console.log('预期利润率:', cost.expectedProfitMargin, '%');
  console.log('成本构成:');
  console.log('  采集:', cost.costBreakdown.collection, ' (', cost.costBreakdownPercent.collection, '%)');
  console.log('  加工:', cost.costBreakdown.processing, ' (', cost.costBreakdownPercent.processing, '%)');
  console.log('  存储:', cost.costBreakdown.storage, ' (', cost.costBreakdownPercent.storage, '%)');
  console.log('  维护:', cost.costBreakdown.maintenance, ' (', cost.costBreakdownPercent.maintenance, '%)');
  console.log('  其他:', cost.costBreakdown.other, ' (', cost.costBreakdownPercent.other, '%)');

  console.log('\n【三、市场比较分析】');
  console.log('-'.repeat(60));
  const market = helper.compareMarket(input.market, input.productProfile);
  console.log('竞品数量:', market.competitorCount, '个');
  console.log('市场均价: ¥', market.averagePrice.toLocaleString());
  console.log('价格区间: ¥', market.priceRange.min.toLocaleString(), ' ~ ¥', market.priceRange.max.toLocaleString());
  console.log('市场定位:', market.marketPosition);
  console.log('价格百分位:', market.pricePositionPercentile, '%');
  console.log('竞争力评分:', market.competitivenessScore, '分');
  console.log('市场趋势:', market.marketTrend);
  console.log('主要竞品分析:');
  market.topCompetitors.forEach((comp, index) => {
    console.log(`  ${index + 1}. ${comp.name} (¥${comp.price.toLocaleString()})`);
    console.log(`     优势: ${comp.advantages.join('、')}`);
    console.log(`     差距: ${comp.gaps.join('、')}`);
  });

  console.log('\n【四、定价计算】');
  console.log('-'.repeat(60));
  const pricing = helper.calculatePricing(input, profile, cost, market);
  console.log('建议价格区间:');
  console.log('  最低价: ¥', pricing.suggestedPriceRange.min.toLocaleString());
  console.log('  推荐价: ¥', pricing.suggestedPriceRange.suggested.toLocaleString());
  console.log('  最高价: ¥', pricing.suggestedPriceRange.max.toLocaleString());

  console.log('\n影响因素排序:');
  pricing.factorRanking.forEach((factor, index) => {
    const sign = factor.direction === 'positive' ? '+' : '';
    console.log(`  ${index + 1}. ${factor.factor}: ${sign}${factor.impactPercent}% (${sign}¥${factor.impact.toLocaleString()})`);
    console.log(`     ${factor.description}`);
  });

  console.log('\n折扣边界:');
  console.log('  最大折扣:', pricing.discountBoundary.maxDiscount, '%');
  console.log('  最低成交建议价: ¥', pricing.discountBoundary.minPrice.toLocaleString());
  console.log('  建议最低成交价: ¥', pricing.discountBoundary.suggestedMinPrice.toLocaleString());
  console.log('  批量折扣:');
  pricing.discountBoundary.volumeDiscounts.forEach(tier => {
    console.log(`    采购量 ¥${tier.threshold.toLocaleString()}+ : 折扣 ${tier.discount}%, 单价 ¥${tier.price.toLocaleString()}`);
  });

  console.log('\n最低成交提醒:');
  console.log('  是否触发预警:', pricing.minDealReminder.triggered ? '是' : '否');
  console.log('  最低保本价: ¥', pricing.minDealReminder.minPrice.toLocaleString());
  console.log('  成本覆盖率:', pricing.minDealReminder.costCoverage, '%');
  console.log('  提醒:', pricing.minDealReminder.warning);

  console.log('\n不同授权方式报价:');
  pricing.authorizationPricing.forEach(auth => {
    console.log(`  ${auth.label}: ¥${auth.price.toLocaleString()} ${auth.unit}`);
    console.log(`    ${auth.description}`);
  });

  console.log('\n缺失项:', pricing.missingItems.length > 0 ? pricing.missingItems.join('、') : '无');
  console.log('敏感项提醒:', pricing.sensitiveItemWarnings.length > 0 ? pricing.sensitiveItemWarnings.join('；') : '无');

  console.log('\n【五、定价说明文本】');
  console.log('-'.repeat(60));
  const description = helper.generateDescription(
    input.productProfile,
    profile,
    cost,
    market,
    pricing
  );

  console.log('标题:', description.title);
  console.log('\n摘要:');
  console.log(description.summary);
  console.log('\n价格说明:');
  console.log(description.priceExplanation);
  console.log('\n价值主张:');
  description.valueProposition.forEach((vp, i) => {
    console.log(`  ${i + 1}. ${vp}`);
  });
  console.log('\n成本解读:');
  console.log(description.costBreakdown);
  console.log('\n市场定位:');
  console.log(description.marketPosition);
  console.log('\n常见问题:');
  description.faq.forEach((item, index) => {
    console.log(`  Q${index + 1}: ${item.question}`);
    console.log(`  A: ${item.answer}\n`);
  });
  console.log('免责声明:', description.disclaimer);

  console.log('\n【六、综合定价结果】');
  console.log('-'.repeat(60));
  const fullResult = helper.fullPricingAnalysis(input);
  console.log('综合评分:', fullResult.profile.overallScore, '分');
  console.log('建议售价: ¥', fullResult.pricing.suggestedPriceRange.suggested.toLocaleString());
  console.log('价格区间: ¥', fullResult.pricing.suggestedPriceRange.min.toLocaleString(),
    ' ~ ¥', fullResult.pricing.suggestedPriceRange.max.toLocaleString());
  console.log('警告数量:', fullResult.warnings.length, '条');
  console.log('缺失字段:', fullResult.missingFields.length > 0 ? fullResult.missingFields.join('、') : '无');

  console.log('\n' + '='.repeat(60));
  console.log('示例运行完成！');
  console.log('='.repeat(60));
}

runDemo();
