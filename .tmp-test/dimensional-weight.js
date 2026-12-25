"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateDimensionalWeight = calculateDimensionalWeight;
exports.unitLabel = unitLabel;
const format_1 = require("./format");
function calculateDimensionalWeight(input) {
    const length = Math.max(0, Number(input.length) || 0);
    const width = Math.max(0, Number(input.width) || 0);
    const height = Math.max(0, Number(input.height) || 0);
    const actualWeight = Math.max(0, Number(input.actualWeight) || 0);
    const divisor = Number(input.divisor) || 139;
    const increment = Number(input.increment) || 1;
    const volume = length * width * height;
    const dimensionalWeight = divisor > 0 ? volume / divisor : 0;
    const rawMax = Math.max(actualWeight, dimensionalWeight);
    const billableWeight = (0, format_1.roundUpToIncrement)(rawMax, increment);
    const roundingDelta = (0, format_1.round)(billableWeight - rawMax, 3);
    const limitingFactor = dimensionalWeight > actualWeight ? "dimensional" : "actual";
    const ratePerUnit = Math.max(0, Number(input.ratePerUnit) || 0);
    const estimatedShippingCost = ratePerUnit > 0 ? (0, format_1.round)(billableWeight * ratePerUnit) : null;
    return {
        volume: (0, format_1.round)(volume, 1),
        dimensionalWeight: (0, format_1.round)(dimensionalWeight, 3),
        actualWeight: (0, format_1.round)(actualWeight, 3),
        billableWeight: (0, format_1.round)(billableWeight, increment < 1 ? 1 : 0),
        roundingDelta,
        limitingFactor,
        estimatedShippingCost,
    };
}
function unitLabel(unitSystem, kind) {
    if (unitSystem === "metric") {
        return kind === "length" ? "cm" : "kg";
    }
    return kind === "length" ? "in" : "lb";
}
