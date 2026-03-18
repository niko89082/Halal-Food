import type { Permission } from '@warden/shared';

export interface PermissionEvalResult {
  allowed: boolean;
  requires_approval: boolean;
  matching_rule?: Permission;
  reason: string;
}

function matchesPattern(pattern: string, value: string): boolean {
  if (pattern === '*') return true;

  const parts = pattern.split('.');
  const valueParts = value.split('.');

  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === '*') {
      if (i === parts.length - 1) return true;
      continue;
    }
    if (i >= valueParts.length) return false;
    if (parts[i] !== valueParts[i]) return false;
  }

  return parts.length === valueParts.length;
}

function matchesAction(ruleAction: string, requestedAction: string): boolean {
  if (ruleAction === 'any') return true;
  return ruleAction === requestedAction;
}

export function evaluatePermission(
  permissions: Permission[],
  resource: string,
  action: string,
): PermissionEvalResult {
  if (permissions.length === 0) {
    return {
      allowed: false,
      requires_approval: false,
      reason: 'No permission rules defined — denied by default',
    };
  }

  const matchingRules = permissions.filter(
    (p) => matchesPattern(p.resource, resource) && matchesAction(p.action, action),
  );

  if (matchingRules.length === 0) {
    return {
      allowed: false,
      requires_approval: false,
      reason: `No matching rule for ${resource}:${action} — denied by default`,
    };
  }

  // Deny rules take precedence
  const denyRule = matchingRules.find((r) => r.effect === 'deny');
  if (denyRule) {
    return {
      allowed: false,
      requires_approval: false,
      matching_rule: denyRule,
      reason: `Explicitly denied by rule on ${denyRule.resource}:${denyRule.action}`,
    };
  }

  // Find the most specific allow rule (longest resource pattern wins)
  const allowRules = matchingRules
    .filter((r) => r.effect === 'allow')
    .sort((a, b) => b.resource.length - a.resource.length);

  const bestMatch = allowRules[0];
  if (!bestMatch) {
    return {
      allowed: false,
      requires_approval: false,
      reason: `No allow rule for ${resource}:${action} — denied by default`,
    };
  }

  if (bestMatch.requires_approval) {
    return {
      allowed: true,
      requires_approval: true,
      matching_rule: bestMatch,
      reason: `Allowed by rule on ${bestMatch.resource}:${bestMatch.action} — requires approval`,
    };
  }

  return {
    allowed: true,
    requires_approval: false,
    matching_rule: bestMatch,
    reason: `Allowed by rule on ${bestMatch.resource}:${bestMatch.action}`,
  };
}
