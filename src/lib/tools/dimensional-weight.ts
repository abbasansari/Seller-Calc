import { round, roundUpToIncrement } from "./format";

export interface CarrierPreset {
  id: string;
  name: string;
  unitSystem: "imperial" | "metric";
  divisor: number;
  increment: number;
  notes: string;
}

export interface DimensionalWeightInput {
  unitSystem: "imperial" | "metric";
  length: number; // inches or centimetres
  width: number;
  height: number;
  actualWeight: number; // pounds or kilograms
  divisor: number;
  increment: number;
  /** Optional carrier rate per billable weight unit, for a cost estimate. */
  ratePerUnit?: number;
}

export interface DimensionalWeightResult {
  volume: number; // cubic inches or cubic centimetres
  dimensionalWeight: number; // lb or kg
  actualWeight: number;
  billableWeight: number; // max(actual, dim), rounded UP to increment
  roundingDelta: number; // billable - max(actual, dim)
  limitingFactor: "actual" | "dimensional";
  /** billableWeight × ratePerUnit; `null` when no rate is supplied. */
  estimatedShippingCost: number | null;
}

export function calculateDimensionalWeight(
  input: DimensionalWeightInput,
): DimensionalWeightResult {
  const length = Math.max(0, Number(input.length) || 0);
  const width = Math.max(0, Number(input.width) || 0);
  const height = Math.max(0, Number(input.height) || 0);
  const actualWeight = Math.max(0, Number(input.actualWeight) || 0);
  const divisor = Number(input.divisor) || 139;
  const increment = Number(input.increment) || 1;

  const volume = length * width * height;
  const dimensionalWeight = divisor > 0 ? volume / divisor : 0;

  const rawMax = Math.max(actualWeight, dimensionalWeight);
  const billableWeight = roundUpToIncrement(rawMax, increment);
  const roundingDelta = round(billableWeight - rawMax, 3);

  const limitingFactor = dimensionalWeight > actualWeight ? "dimensional" : "actual";

  const ratePerUnit = Math.max(0, Number(input.ratePerUnit) || 0);
  const estimatedShippingCost =
    ratePerUnit > 0 ? round(billableWeight * ratePerUnit) : null;

  return {
    volume: round(volume, 1),
    dimensionalWeight: round(dimensionalWeight, 3),
    actualWeight: round(actualWeight, 3),
    billableWeight: round(billableWeight, increment < 1 ? 1 : 0),
    roundingDelta,
    limitingFactor,
    estimatedShippingCost,
  };
}

export function unitLabel(unitSystem: "imperial" | "metric", kind: "length" | "weight") {
  if (unitSystem === "metric") {
    return kind === "length" ? "cm" : "kg";
  }
  return kind === "length" ? "in" : "lb";
}
