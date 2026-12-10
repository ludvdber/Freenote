// App version (SemVer). Source of truth stays build.gradle.kts `version`; kept here for reference and
// potential reuse (not displayed in the UI). 1.x.0 = features, 1.0.x = fixes.
export const APP_VERSION = '1.27.0';

export const CATEGORIES = ['SYNTHESE', 'EXAMEN', 'NOTES', 'EXERCICES', 'COURS', 'TFE', 'DIVERS'] as const;

export const MAX_FILE_SIZE = 7 * 1024 * 1024; // 7 MB (PDF)

// Image→PDF upload: up to 8 JPG/PNG images are merged server-side into one PDF.
export const MAX_IMAGES = 8;
export const IMAGE_MAX_SIZE = 8 * 1024 * 1024; // 8 MB per image (matches the backend multipart per-part cap)
// Keep the whole multipart request under the backend's 50 MB max-request-size (leaving room for overhead).
export const MAX_TOTAL_UPLOAD = 45 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png'] as const;

export const DISCORD_OAUTH_URL = '/oauth2/authorization/discord';

export const DISCORD_INVITE_URL =
  import.meta.env.VITE_DISCORD_INVITE_URL ?? 'https://discord.gg/5mYdsDSKk9';

export const KOFI_URL =
  import.meta.env.VITE_KOFI_URL ?? 'https://ko-fi.com/ludovic01';

export const GITHUB_URL =
  import.meta.env.VITE_GITHUB_URL ?? 'https://github.com/ludvdber/Freenote';

/** Boîte mail de l'école (Microsoft 365 depuis la rentrée 2026) + le guide de première connexion. */
export const ISFCE_MAIL_URL = 'https://portal.office.com/';
export const ISFCE_MAIL_GUIDE_URL = 'https://www.isfce.org/public/pdf/documents/mail_365_isfce.pdf';

// Public site origin (no trailing slash) — used to build canonical / og / JSON-LD URLs for SEO.
export const SITE_URL =
  (import.meta.env.VITE_SITE_URL ?? 'https://freenote.be').replace(/\/$/, '');

// Google AdSense — DÉSACTIVÉ depuis 2026-10-25 : le chargeur adsbygoogle.js a été retiré
// d'index.html et ses origines de la CSP (SecurityConfig). Sans VITE_ADSENSE_SLOT, AdBanner affiche
// l'auto-promotion. Réactiver = remettre le chargeur (qui sert aussi la CMP RGPD de Google) ET
// les origines exactes dans la CSP, sinon le navigateur bloque l'encart.
export const ADSENSE_CLIENT =
  import.meta.env.VITE_ADSENSE_CLIENT ?? 'ca-pub-3398993252100042';
export const ADSENSE_SLOT = import.meta.env.VITE_ADSENSE_SLOT ?? '';

// TanStack Query staleTime for rarely-changing data (sections, professors, news, tag suggestions).
// Backend caches these too (5 min Redis), so 15 min on the client avoids useless refetches between pages.
export const STALE_15M = 15 * 60 * 1000;

/** Auto-promo affichée dans les emplacements pub (AdSense refusé) — autre projet de l'auteur. */
export const ACCIO_URL = 'https://acciolauncher.be/';
/** Lien affilié Instant Gaming (code coolroi). */
export const INSTANT_GAMING_URL = 'https://www.instant-gaming.com/?igr=coolroi';
