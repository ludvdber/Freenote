import { describe, it, expect } from 'vitest';
import { isBotUserAgent } from '../i18n';

describe('isBotUserAgent', () => {
  it('reconnaît les robots d\'indexation et les navigateurs headless', () => {
    expect(isBotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true);
    expect(isBotUserAgent('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0)')).toBe(true);
    expect(isBotUserAgent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/131.0 Safari/537.36')).toBe(true);
    expect(isBotUserAgent('Mozilla/5.0 (Linux; Android 11) Chrome-Lighthouse')).toBe(true);
  });

  it('laisse passer un navigateur ordinaire', () => {
    expect(isBotUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36')).toBe(false);
    expect(isBotUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1')).toBe(false);
  });
});
