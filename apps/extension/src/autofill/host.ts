import type { SiteConfig } from './types.js';

/** Match a host name against a pattern. "*.example.com" matches sub.example.com but not example.com itself. */
export function matchesHost(pattern: string, host: string): boolean {
  const p = pattern.trim().toLowerCase();
  const h = host.trim().toLowerCase();
  if (!p || !h) return false;
  if (p.startsWith('*.')) return h.endsWith(p.slice(1)) && h.length > p.length - 1;
  return p === h;
}

export function findSiteConfig(configs: readonly SiteConfig[], url: string): SiteConfig | undefined {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return undefined;
  }
  return configs.find((config) => config.hosts.some((pattern) => matchesHost(pattern, host)));
}

/** Match patterns for the browser's optional host permissions, one per host in the config. */
export function permissionPatterns(config: SiteConfig): string[] {
  return config.hosts.map((host) => `https://${host.trim().toLowerCase()}/*`);
}
