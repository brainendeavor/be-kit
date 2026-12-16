import { afterEach, describe, expect, it } from 'vitest';
import {
  clearIconRegistry,
  lucideNodeToSvg,
  registerIcon,
  registerIconLibrary,
  registerLucideIcons,
  resolveIconSvg,
} from '../../src/components/icon/registry.js';

describe('Icon registry & tree-shakeable Lucide adapter', () => {
  afterEach(() => {
    clearIconRegistry();
  });

  it('resolves built-in chrome icons with zero setup', async () => {
    const svg = await resolveIconSvg('search');
    expect(svg).toContain('<svg');
    expect(svg).toContain('viewBox="0 0 24 24"');
  });

  it('resolves directly registered custom icons', async () => {
    registerIcon('spark', '<path d="M12 2v20"/>');
    const svg = await resolveIconSvg('spark');
    expect(svg).toContain('<path d="M12 2v20"/>');
  });

  it('supports pluggable icon libraries and tree-shakeable Lucide node definitions', async () => {
    const lucideNode = [
      ['circle', { cx: 12, cy: 12, r: 9 }],
      ['path', { d: 'M12 8v8' }],
    ] as const;

    const converted = lucideNodeToSvg(lucideNode);
    expect(converted).toContain('<circle cx="12" cy="12" r="9"/>');

    registerLucideIcons({ ActivityPulse: lucideNode });
    expect(await resolveIconSvg('activity-pulse')).toContain('<path d="M12 8v8"/>');
    expect(await resolveIconSvg('ActivityPulse')).toContain('<path d="M12 8v8"/>');

    registerIconLibrary('custom', (name) => (name === 'ping' ? '<circle cx="12" cy="12" r="4"/>' : null));
    expect(await resolveIconSvg('ping', 'custom')).toContain('r="4"');
  });
});
