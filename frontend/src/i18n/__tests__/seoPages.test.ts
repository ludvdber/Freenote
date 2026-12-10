import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import fr from '../fr.json';

/**
 * Le backend (SeoPageResolver) écrit les aperçus de liens des pages fixes depuis
 * src/main/resources/seo/pages.json, copie des textes FR. Ce test casse si l'un bouge sans l'autre.
 */
type Meta = { title: string; description: string };
const pages: Record<string, Meta> = JSON.parse(
  readFileSync(resolve(__dirname, '../../../../src/main/resources/seo/pages.json'), 'utf8'),
);
const f = fr as any;
const suffix = (s: string) => `${s} · Freenote`;

const TOOLS: Record<string, string> = {
  flashcards: 'flashcards', quiz: 'quiz', 'calculateur-ip': 'ipv4', 'calculateur-ipv6': 'ipv6',
  'diagramme-uml': 'mermaid', gantt: 'gantt', 'calculateur-moyenne': 'grade', 'table-de-verite': 'truth',
  'convertisseur-bases': 'base', base64: 'base64', jwt: 'jwt',
};

const expected: Record<string, Meta> = {
  '/': { title: 'Freenote : éclaire ta promo', description: f.home.metaDescription },
  '/browse': { title: suffix(f.nav.browse), description: f.resources.metaDescription },
  '/guides': { title: suffix(f.guides.title), description: f.guides.metaDescription },
  '/news': { title: suffix(f.nav.news), description: f.news.metaDescription },
  '/a-propos': { title: suffix(f.about.metaTitle), description: f.about.metaDescription },
  '/manques': { title: f.gaps.metaTitle, description: f.gaps.metaDescription },
  '/reviser': { title: suffix(f.reviser.title), description: f.reviser.metaDescription },
  '/outils': { title: suffix(f.tools.title), description: f.tools.metaDescription },
  ...Object.fromEntries(Object.entries(TOOLS).map(([slug, key]) => [
    `/outils/${slug}`,
    { title: suffix(f.tools[key].seoTitle), description: f.tools[key].seoDescription },
  ])),
};

describe('seo/pages.json', () => {
  it('reprend exactement les titres et descriptions FR des pages', () => {
    expect(pages).toEqual(expected);
  });
});
