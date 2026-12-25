const assert = require("assert");
const { round, formatCurrency } = require("./format.js");
const { MARKETPLACE_PRESETS, CARRIER_PRESETS } = require("./presets.js");
const { calculateEcommerceFees, referralPercentForPrice, singleTierFromPercent } = require("./ecommerce-fees.js");
const { calculateDimensionalWeight } = require("./dimensional-weight.js");
const { buildAndValidateUtm, normalizeUtmValue, UTM_CHANNEL_PRESETS, utmHistoryToCsv, utmHistoryToJson, UTM_STORAGE_KEY, LEGACY_UTM_HISTORY_KEY } = require("./utm-builder.js");
const { filterRules, computeProgress, checklistToMarkdown, isCustomChecklistItem } = require("./compliance-checklist.js");

// 1. Ecommerce fees — tax included case
const r1 = calculateEcommerceFees({
  currency: "GBP",
  sellingPrice: 50,
  taxIncluded: true,
  taxRatePercent: 20,
  referralPercent: 6.5,
  paymentPercent: 3,
  fixedFee: 0.2,
  productCost: 12,
  shippingCost: 4,
  packagingCost: 1,
  adSpend: 8,
});
console.log("ecommerce (tax included):", JSON.stringify(r1));
// Net revenue = 50/1.2 = 41.67; fees = 50*0.065+50*0.03+0.2 = 3.25+1.5+0.2=4.95; cost=12+4+1+8+4.95=29.95; profit=41.67-29.95=11.72; margin=28.13%
assert(Math.abs(r1.netRevenue - 41.67) < 0.02);
assert(Math.abs(r1.totalFees - 4.95) < 0.01);
assert(Math.abs(r1.totalCost - 29.95) < 0.01);
assert(Math.abs(r1.netProfit - 11.72) < 0.02);
assert(Math.abs(r1.netMarginPercent - 28.13) < 0.05);
assert(Math.abs(r1.breakEvenRoas - (50 / 19.72)) < 0.05);

// zero revenue edge -> margin null, roas null
const r2 = calculateEcommerceFees({ currency: "USD", sellingPrice: 0, taxIncluded: false, taxRatePercent: 0, referralPercent: 0, paymentPercent: 0, fixedFee: 0, productCost: 0, shippingCost: 0, packagingCost: 0, adSpend: 0 });
assert.strictEqual(r2.netMarginPercent, null);
assert.strictEqual(r2.breakEvenRoas, null);

// negative adspend clamped -> no crash
calculateEcommerceFees({ currency: "USD", sellingPrice: -5, taxIncluded: false, taxRatePercent: 0, referralPercent: 0, paymentPercent: 0, fixedFee: 0, productCost: 0, shippingCost: 0, packagingCost: 0, adSpend: -10 });

// 2. Dimensional weight — imperial
const dw = calculateDimensionalWeight({ unitSystem: "imperial", length: 12, width: 8, height: 6, actualWeight: 2, divisor: 139, increment: 1 });
console.log("dim weight imperial:", JSON.stringify(dw));
assert.strictEqual(dw.volume, 576);
assert(Math.abs(dw.dimensionalWeight - 4.144) < 0.001);
assert.strictEqual(dw.limitingFactor, "dimensional");
assert.strictEqual(dw.billableWeight, 5); // ceil(4.144)=5, max(actual=2, dim=4.144)=4.144 → 5

// metric
const dw2 = calculateDimensionalWeight({ unitSystem: "metric", length: 30, width: 20, height: 15, actualWeight: 0.8, divisor: 5000, increment: 0.5 });
console.log("dim weight metric:", JSON.stringify(dw2));
assert.strictEqual(dw2.volume, 9000);
assert(Math.abs(dw2.dimensionalWeight - 1.8) < 0.001);
assert.strictEqual(dw2.limitingFactor, "dimensional");
assert.strictEqual(dw2.billableWeight, 2.0); // ceil(1.8/0.5)*0.5 = 2

// 3. UTM builder
const u1 = buildAndValidateUtm({ baseUrl: "https://example.com/page?ref=abc", source: "Newsletter", medium: "Email", campaign: "Summer Sale", separator: "_" });
console.log("utm url:", u1.url);
assert(u1.valid === true);
assert(u1.url.includes("utm_source=newsletter"));
assert(u1.url.includes("utm_medium=email"));
assert(u1.url.includes("utm_campaign=summer_sale"));
assert(u1.url.includes("ref=abc")); // preserved existing param

// missing required -> invalid
const u2 = buildAndValidateUtm({ baseUrl: "https://example.com", source: "", medium: "", campaign: "" });
assert(u2.valid === false);
assert(u2.url === null);
assert(u2.issues.some(i => i.level === "error"), "expected error issues");

// uppercase warning
const u3 = buildAndValidateUtm({ baseUrl: "https://example.com", source: "NewsLetter", medium: "Email", campaign: "Sale" });
assert(u3.issues.some(i => i.field === "utm_source" && i.level === "warning"), "expected uppercase warning");

// invalid base url
const u4 = buildAndValidateUtm({ baseUrl: "not a url", source: "s", medium: "m", campaign: "c" });
assert(u4.valid === false);
assert(u4.url === null);

// 4. Compliance rules filter
const usLaunch = filterRules("US", "store_launch");
assert(usLaunch.length > 0);
assert(usLaunch.every(r => r.regions.includes("US") && r.scenarios.includes("store_launch")));
const gdprEu = filterRules("EU", "gdpr_ready");
assert(gdprEu.length > 0);
assert(gdprEu.every(r => r.regions.includes("EU") && r.scenarios.includes("gdpr_ready")));
const progress = computeProgress(["us-licenses", "us-terms"], usLaunch.length);
assert.strictEqual(progress.done, 2);
assert(progress.total === usLaunch.length);

// 5. Referral tiers + discounts + returns (v2 fee features)
const tiers = [
  { id: "t1", upTo: 25, percent: 15 },
  { id: "t2", upTo: 100, percent: 12 },
  { id: "t3", percent: 8 },
];
assert.strictEqual(referralPercentForPrice(tiers, 10, 6.5), 15);
assert.strictEqual(referralPercentForPrice(tiers, 60, 6.5), 12);
assert.strictEqual(referralPercentForPrice(tiers, 500, 6.5), 8);
assert.strictEqual(referralPercentForPrice(undefined, 500, 6.5), 6.5);
assert.strictEqual(referralPercentForPrice([], 500, 6.5), 6.5);
assert.strictEqual(singleTierFromPercent(7.5).percent, 7.5);

// Tiered fee calc: $50 item, 10% discount -> fee base $45 -> 12% bracket;
// 20% return rate * ($5 ship + $3 handling) = $1.60 expected return cost.
const rt = calculateEcommerceFees({
  currency: "USD", sellingPrice: 50, taxIncluded: false, taxRatePercent: 0,
  referralPercent: 15, paymentPercent: 0, fixedFee: 0,
  productCost: 10, shippingCost: 0, packagingCost: 0, adSpend: 0,
  discountPercent: 10, returnRatePercent: 20, returnShippingCost: 5, returnHandlingCost: 3,
  referralTiers: tiers,
});
console.log("fees v2:", JSON.stringify(rt));
assert(Math.abs(rt.discountAmount - 5) < 0.01);
assert(Math.abs(rt.effectivePrice - 45) < 0.01);
assert(Math.abs(rt.referralPercentApplied - 12) < 0.001);
assert(Math.abs(rt.totalFees - 5.4) < 0.01); // 45 * 12%
assert(Math.abs(rt.expectedReturnCost - 1.6) < 0.01);
assert(Math.abs(rt.returnAdjustedPayout - (rt.netProfit - 1.6)) < 0.01);

// Flat-rate fallback still works when no tiers
const rf = calculateEcommerceFees({
  currency: "USD", sellingPrice: 50, taxIncluded: false, taxRatePercent: 0,
  referralPercent: 6.5, paymentPercent: 3, fixedFee: 0.25,
  productCost: 0, shippingCost: 0, packagingCost: 0, adSpend: 0,
});
assert(Math.abs(rf.referralPercentApplied - 6.5) < 0.001);
assert.strictEqual(rf.expectedReturnCost, 0);

// 6. Dimensional weight v2 — custom divisor, increments, rate estimate
const dwCustom = calculateDimensionalWeight({ unitSystem: "imperial", length: 12, width: 12, height: 12, actualWeight: 1, divisor: 200, increment: 0.5 });
assert.strictEqual(dwCustom.volume, 1728);
assert(Math.abs(dwCustom.dimensionalWeight - 8.64) < 0.001);
assert.strictEqual(dwCustom.billableWeight, 9); // ceil(8.64/0.5)*0.5
assert.strictEqual(dwCustom.estimatedShippingCost, null);
const dwRate = calculateDimensionalWeight({ unitSystem: "imperial", length: 12, width: 12, height: 12, actualWeight: 1, divisor: 200, increment: 0.5, ratePerUnit: 4 });
assert.strictEqual(dwRate.estimatedShippingCost, 36); // 9 lb * $4
const dwInc01 = calculateDimensionalWeight({ unitSystem: "metric", length: 30, width: 20, height: 15, actualWeight: 0.8, divisor: 4000, increment: 0.1 });
assert(Math.abs(dwInc01.billableWeight - 2.3) < 0.001); // dim 2.25 -> ceil to 0.1 = 2.3
assert(CARRIER_PRESETS.some(c => c.id === "custom"));

// 7. UTM v2 — force lowercase, channel presets, storage keys, exports
assert.strictEqual(normalizeUtmValue("Spring Sale 2026"), "spring-sale-2026");
assert.strictEqual(normalizeUtmValue("Spring Sale 2026", "-", true), "Spring-Sale-2026");
const u5 = buildAndValidateUtm({ baseUrl: "https://example.com", source: "Instagram", medium: "Social", campaign: "Launch", forceLowercase: false });
assert(u5.url.includes("utm_source=Instagram"), "case preserved when forceLowercase=false");
const u6 = buildAndValidateUtm({ baseUrl: "https://example.com", source: "Instagram", medium: "Social", campaign: "Launch", forceLowercase: true });
assert(u6.url.includes("utm_source=instagram"));
assert(UTM_CHANNEL_PRESETS.length >= 6);
assert(UTM_CHANNEL_PRESETS.some(c => c.id === "instagram" && c.source === "instagram" && c.medium === "social"));
assert.strictEqual(UTM_STORAGE_KEY, "sellercalc:utm:v1");
assert.strictEqual(LEGACY_UTM_HISTORY_KEY, "sellercalc_utm_history");
const hist = [{ id: "a", label: "Test", url: "https://x.com/?utm_source=a", createdAt: 1700000000000 }];
assert(utmHistoryToCsv(hist).includes("Test"));
assert(JSON.parse(utmHistoryToJson(hist))[0].id === "a");

// 8. Compliance custom items + markdown export
assert(isCustomChecklistItem({ id: "x", title: "Check supplier", done: false }));
assert(!isCustomChecklistItem({ id: "x", title: "", done: false }));
assert(!isCustomChecklistItem("nope"));
const md = checklistToMarkdown("US", "store_launch", usLaunch.slice(0, 3), ["us-licenses"], [
  { id: "c1", title: "Verify EIN", done: true },
  { id: "c2", title: "Renew resale cert", description: "State level", done: false },
]);
assert(md.includes("Custom action items"));
assert(md.includes("- [x] Verify EIN"));
assert(md.includes("- [ ] Renew resale cert"));
assert(md.includes("Custom items: 2 (1 done)"));
assert(MARKETPLACE_PRESETS.find(p => p.id === "amazon-fbm").referralTiers.length === 3);

console.log("\nAll logic tests passed ✅");
