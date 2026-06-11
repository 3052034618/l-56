import { CostInput, CostAnalysisResult } from '../types';

export function analyzeCost(input: CostInput): CostAnalysisResult {
  const collection = input.collectionCost || 0;
  const processing = input.processingCost || 0;
  const storage = input.storageCost || 0;
  const maintenance = input.maintenanceCost || 0;
  const other = input.otherCosts || 0;

  const totalFixedCost = collection + processing + other;
  const totalVariableCost = storage + maintenance;
  const totalCost = totalFixedCost + totalVariableCost;

  const lifecycleMonths = input.expectedLifecycleMonths || 12;
  const monthlyCost = totalCost / lifecycleMonths;

  const costBreakdown = {
    collection,
    processing,
    storage,
    maintenance,
    other
  };

  const costBreakdownPercent = {
    collection: totalCost > 0 ? Math.round((collection / totalCost) * 100) : 0,
    processing: totalCost > 0 ? Math.round((processing / totalCost) * 100) : 0,
    storage: totalCost > 0 ? Math.round((storage / totalCost) * 100) : 0,
    maintenance: totalCost > 0 ? Math.round((maintenance / totalCost) * 100) : 0,
    other: totalCost > 0 ? Math.round((other / totalCost) * 100) : 0
  };

  const expectedRoi = input.expectedRoi || 0.3;
  const minProfitablePrice = Math.round(totalCost * (1 + expectedRoi));
  const expectedProfitMargin = expectedRoi * 100;

  const costPerUnit = totalCost;

  return {
    totalFixedCost: Math.round(totalFixedCost),
    totalVariableCost: Math.round(totalVariableCost),
    totalCost: Math.round(totalCost),
    monthlyCost: Math.round(monthlyCost),
    costPerUnit: Math.round(costPerUnit),
    costBreakdown: {
      collection: Math.round(collection),
      processing: Math.round(processing),
      storage: Math.round(storage),
      maintenance: Math.round(maintenance),
      other: Math.round(other)
    },
    costBreakdownPercent,
    minProfitablePrice,
    expectedProfitMargin
  };
}

export function validateCostInput(input: CostInput): { valid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  const allCosts = [
    input.collectionCost,
    input.processingCost,
    input.storageCost,
    input.maintenanceCost,
    input.otherCosts
  ];
  const hasAnyCost = allCosts.some(c => c !== undefined && c > 0);

  if (!hasAnyCost) {
    warnings.push('未录入任何成本数据，定价将仅基于市场比较');
  }

  if (input.collectionCost !== undefined && input.collectionCost < 0) {
    errors.push('采集整理成本不能为负数');
  }
  if (input.processingCost !== undefined && input.processingCost < 0) {
    errors.push('加工处理成本不能为负数');
  }
  if (input.storageCost !== undefined && input.storageCost < 0) {
    errors.push('存储成本不能为负数');
  }
  if (input.maintenanceCost !== undefined && input.maintenanceCost < 0) {
    errors.push('维护成本不能为负数');
  }

  if (input.expectedRoi !== undefined) {
    if (input.expectedRoi < 0) {
      errors.push('预期投资回报率不能为负数');
    } else if (input.expectedRoi > 5) {
      warnings.push('预期投资回报率超过500%，请确认是否合理');
    }
  }

  if (input.expectedLifecycleMonths !== undefined) {
    if (input.expectedLifecycleMonths <= 0) {
      errors.push('预期生命周期必须大于0');
    } else if (input.expectedLifecycleMonths > 120) {
      warnings.push('预期生命周期超过10年，请确认是否合理');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}
