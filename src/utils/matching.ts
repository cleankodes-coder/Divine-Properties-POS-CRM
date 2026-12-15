import { Lead, Property } from '../types/crm';

export interface MatchCriterion {
  label: string;
  met: boolean;
  compromise?: boolean;
}

export interface PropertyMatchResult {
  property: Property;
  score: number;
  criteria: MatchCriterion[];
  budgetDiff: number; // positive means under budget, negative means over budget
  badge: 'Exact Fit' | 'Strong Match' | 'Stretch Option' | 'Alternative';
}

function parsePlotSizeMarla(sizeStr: string): number {
  const lower = sizeStr.toLowerCase();
  const num = parseFloat(lower.replace(/[^0-9.]/g, '')) || 10;
  if (lower.includes('kanal')) return num * 20;
  return num;
}

export function matchPropertiesForLead(lead: Lead, properties: Property[], limit = 12): PropertyMatchResult[] {
  const available = properties.filter((p) => !p.archived && p.status === 'Available');
  const desiredMarla = parsePlotSizeMarla(lead.requiredPlotSize || '10 Marla');

  const results: PropertyMatchResult[] = available.map((prop) => {
    let score = 0;
    const criteria: MatchCriterion[] = [];

    // 1. Budget Compatibility (35 pts)
    const budgetDiff = lead.maxBudget - prop.askingPrice;
    if (prop.askingPrice <= lead.maxBudget && prop.askingPrice >= lead.minBudget * 0.75) {
      score += 35;
      criteria.push({ label: 'Within customer budget', met: true });
    } else if (prop.askingPrice <= lead.maxBudget * 1.08) {
      score += 20;
      criteria.push({
        label: `Slightly exceeds budget (+${Math.round(((prop.askingPrice - lead.maxBudget) / 100000) * 10) / 10} Lakh)`,
        met: false,
        compromise: true,
      });
    } else {
      score += 4;
      criteria.push({ label: 'Exceeds target budget', met: false });
    }

    // 2. DHA Phase / Society (20 pts)
    const phaseMatch =
      prop.phase.toLowerCase() === lead.preferredPhase.toLowerCase() ||
      prop.society.toLowerCase() === lead.preferredArea.toLowerCase();
    if (prop.phase.toLowerCase() === lead.preferredPhase.toLowerCase()) {
      score += 20;
      criteria.push({ label: `Preferred ${prop.phase}`, met: true });
    } else if (phaseMatch) {
      score += 12;
      criteria.push({ label: `Same area (${prop.society})`, met: true, compromise: true });
    } else {
      criteria.push({ label: `Different phase (${prop.phase})`, met: false, compromise: true });
    }

    // 3. Plot Size (20 pts)
    const marlaDiff = Math.abs(prop.areaMarla - desiredMarla);
    if (marlaDiff === 0) {
      score += 20;
      criteria.push({ label: 'Exact plot size', met: true });
    } else if (marlaDiff <= 3) {
      score += 11;
      criteria.push({ label: `Close size (${prop.areaMarla} Marla)`, met: false, compromise: true });
    } else {
      criteria.push({ label: `Different size (${prop.areaMarla} Marla)`, met: false });
    }

    // 4. Preferred Sector (12 pts)
    if (lead.preferredSector && prop.sector.toLowerCase() === lead.preferredSector.toLowerCase()) {
      score += 12;
      criteria.push({ label: `Preferred Sector ${prop.sector}`, met: true });
    } else if (lead.preferredSector) {
      score += 4;
      criteria.push({ label: `Adjacent sector (Sector ${prop.sector})`, met: false, compromise: true });
    } else {
      score += 8;
    }

    // 5. Property Category (6 pts)
    if (prop.category === lead.propertyType) {
      score += 6;
    } else {
      criteria.push({ label: `Category: ${prop.category}`, met: false, compromise: true });
    }

    // 6. Possession & Purpose (7 pts)
    const possessionOk =
      lead.possessionPreference === 'Flexible' ||
      prop.possessionStatus === lead.possessionPreference;
    if (possessionOk) {
      score += 4;
      if (lead.possessionPreference !== 'Flexible') {
        criteria.push({ label: `Possession: ${prop.possessionStatus}`, met: true });
      }
    } else {
      criteria.push({ label: `Possession is ${prop.possessionStatus}`, met: false, compromise: true });
    }

    if (
      (lead.purpose === 'Investment' && (prop.purpose === 'Investment' || prop.purpose === 'Sale')) ||
      prop.purpose === 'Sale'
    ) {
      score += 3;
      criteria.push({ label: `Matching ${lead.purpose.toLowerCase()} preference`, met: true });
    }

    const finalScore = Math.min(99, Math.max(18, score));
    const badge: PropertyMatchResult['badge'] =
      finalScore >= 90
        ? 'Exact Fit'
        : finalScore >= 75
        ? 'Strong Match'
        : finalScore >= 58
        ? 'Stretch Option'
        : 'Alternative';

    return {
      property: prop,
      score: finalScore,
      criteria,
      budgetDiff,
      badge,
    };
  });

  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function findMatchingBuyersForProperty(property: Property, leads: Lead[], minScore = 75): {
  lead: Lead;
  score: number;
}[] {
  const activeBuyers = leads.filter(
    (l) => !l.archived && (l.category === 'Buyer' || l.category === 'Investor') && l.status === 'Active' && !l.doNotContact
  );
  const matches: { lead: Lead; score: number }[] = [];

  for (const lead of activeBuyers) {
    const res = matchPropertiesForLead(lead, [property], 1);
    if (res.length > 0 && res[0].score >= minScore) {
      matches.push({ lead, score: res[0].score });
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}
