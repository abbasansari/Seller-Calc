export type Region = "US" | "UK" | "EU";
export type Scenario = "store_launch" | "gdpr_ready" | "checkout_tax";

export interface ComplianceRule {
  id: string;
  title: string;
  description: string;
  regions: Region[];
  scenarios: Scenario[];
  category: string;
  severity: "required" | "recommended";
  reference?: string;
}

export interface ChecklistConfig {
  region: Region;
  scenario: Scenario;
  checkedIds: string[];
}

import rawRules from "./compliance-rules.json";
import { DATA_LAST_UPDATED } from "./presets";

const RULES: ComplianceRule[] = rawRules as unknown as ComplianceRule[];

export function allRules(): ComplianceRule[] {
  return RULES;
}

export function filterRules(region: Region, scenario: Scenario): ComplianceRule[] {
  return RULES.filter(
    (r) => r.regions.includes(region) && r.scenarios.includes(scenario),
  );
}

export function filterRulesById(rules: ComplianceRule[], ids: string[]): ComplianceRule[] {
  const idSet = new Set(ids);
  return rules.filter((r) => idSet.has(r.id));
}

export function groupByCategory(rules: ComplianceRule[]): Record<string, ComplianceRule[]> {
  const groups: Record<string, ComplianceRule[]> = {};
  rules.forEach((r) => {
    if (!groups[r.category]) groups[r.category] = [];
    groups[r.category].push(r);
  });
  return groups;
}

export function computeProgress(checkedIds: string[], total: number): { done: number; total: number; percent: number } {
  const done = checkedIds.length;
  const percent = total > 0 ? roundPercent((done / total) * 100) : 0;
  return { done, total, percent };
}

export function ruleCountsBySeverity(rules: ComplianceRule[]): { required: number; recommended: number } {
  return {
    required: rules.filter((r) => r.severity === "required").length,
    recommended: rules.filter((r) => r.severity === "recommended").length,
  };
}

export function checklistToMarkdown(
  region: Region,
  scenario: Scenario,
  rules: ComplianceRule[],
  checkedIds: string[],
): string {
  const checked = new Set(checkedIds);
  const { required, recommended } = ruleCountsBySeverity(rules);
  const date = new Date().toISOString().slice(0, 10);
  const lines: string[] = [];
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
      if (r.reference) lines.push(`  - Reference: ${r.reference}`);
      lines.push("");
    });
  });
  lines.push("---");
  lines.push(`Generated with [SellerCalc](https://sellercalc.example.com) · Data last updated ${DATA_LAST_UPDATED}`);
  return lines.join("\n");
}

export function printFriendlyStyles(): string {
  return `
@media print {
  body { background: #fff !important; color: #000; }
  .no-print, .no-print * { display: none !important; }
  .print-break { break-inside: avoid; }
}
`;
}

function scenarioLabel(s: Scenario): string {
  const map: Record<Scenario, string> = {
    store_launch: "Store Launch",
    gdpr_ready: "GDPR / UK-GDPR Readiness",
    checkout_tax: "Checkout Tax Display",
  };
  return map[s];
}

function roundPercent(value: number): number {
  return Math.round(value * 10) / 10;
}
