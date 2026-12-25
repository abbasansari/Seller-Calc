"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.allRules = allRules;
exports.filterRules = filterRules;
exports.filterRulesById = filterRulesById;
exports.groupByCategory = groupByCategory;
exports.computeProgress = computeProgress;
exports.ruleCountsBySeverity = ruleCountsBySeverity;
exports.checklistToMarkdown = checklistToMarkdown;
exports.printFriendlyStyles = printFriendlyStyles;
exports.DATA_LAST_UPDATED = DATA_LAST_UPDATED;
const compliance_rules_json_1 = __importDefault(require("./compliance-rules.json"));
const RULES = compliance_rules_json_1.default;
function allRules() {
    return RULES;
}
function filterRules(region, scenario) {
    return RULES.filter((r) => r.regions.includes(region) && r.scenarios.includes(scenario));
}
function filterRulesById(rules, ids) {
    const idSet = new Set(ids);
    return rules.filter((r) => idSet.has(r.id));
}
function groupByCategory(rules) {
    const groups = {};
    rules.forEach((r) => {
        if (!groups[r.category])
            groups[r.category] = [];
        groups[r.category].push(r);
    });
    return groups;
}
function computeProgress(checkedIds, total) {
    const done = checkedIds.length;
    const percent = total > 0 ? roundPercent((done / total) * 100) : 0;
    return { done, total, percent };
}
function ruleCountsBySeverity(rules) {
    return {
        required: rules.filter((r) => r.severity === "required").length,
        recommended: rules.filter((r) => r.severity === "recommended").length,
    };
}
function checklistToMarkdown(region, scenario, rules, checkedIds) {
    const checked = new Set(checkedIds);
    const { required, recommended } = ruleCountsBySeverity(rules);
    const date = new Date().toISOString().slice(0, 10);
    const lines = [];
    lines.push(`# Compliance Checklist — ${region} · ${scenarioLabel(scenario)}`);
    lines.push(`Generated ${date}`);
    lines.push(`Source: SellerCalc · ${DATA_LAST_UPDATED}`);
    lines.push("");
    lines.push("## ⚖️ Disclaimer");
    lines.push("Informational checklist only, not legal advice. Consult a qualified attorney before acting.");
    lines.push("");
    lines.push("## Summary");
    lines.push(`- Rules: ${rules.length} (${required} required, ${recommended} recommended)`);
    lines.push(`- Completed: ${checked.size} of ${rules.length}`);
    lines.push("");
    const groups = groupByCategory(rules);
    Object.entries(groups).forEach(([category, items]) => {
        lines.push(`## ${category}`);
        items.forEach((r) => {
            const box = checked.has(r.id) ? "[x]" : "[ ]";
            lines.push(`- ${box} ${r.title}`);
            lines.push(`  - ${r.description}`);
            if (r.reference)
                lines.push(`  - Reference: ${r.reference}`);
            lines.push("");
        });
    });
    lines.push("---");
    lines.push(`Generated with [SellerCalc](https://sellercalc.example.com) · Data last updated ${DATA_LAST_UPDATED}`);
    return lines.join("\n");
}
function printFriendlyStyles() {
    return `
@media print {
  body { background: #fff !important; color: #000; }
  .no-print, .no-print * { display: none !important; }
  .print-break { break-inside: avoid; }
}
`;
}
function DATA_LAST_UPDATED() {
    return "2026-12-23";
}
function scenarioLabel(s) {
    const map = {
        store_launch: "Store Launch",
        gdpr_ready: "GDPR / UK-GDPR Readiness",
        checkout_tax: "Checkout Tax Display",
    };
    return map[s];
}
function roundPercent(value) {
    return Math.round(value * 10) / 10;
}
