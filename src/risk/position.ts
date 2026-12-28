export interface PositionSizeInput {
  capital: number;
  riskPerTrade: number;
  entryPrice: number;
  stopPrice: number;
  leverage: number;
  commission: number;
  minQtyStep?: number;
  minNotional?: number;
}

export function positionSize(input: PositionSizeInput): { qty: number; notional: number; risk: number } {
  const stopDist = Math.abs(input.entryPrice - input.stopPrice);
  if (stopDist <= 0) return { qty: 0, notional: 0, risk: 0 };
  let qty = (input.capital * input.riskPerTrade) / stopDist;
  const maxNotional = input.capital * input.leverage;
  if (qty * input.entryPrice > maxNotional) qty = maxNotional / input.entryPrice;
  if (input.minQtyStep && input.minQtyStep > 0) qty = Math.floor(qty / input.minQtyStep) * input.minQtyStep;
  const notional = qty * input.entryPrice;
  if (input.minNotional && notional < input.minNotional) return { qty: 0, notional: 0, risk: 0 };
  return { qty, notional, risk: qty * stopDist };
}
