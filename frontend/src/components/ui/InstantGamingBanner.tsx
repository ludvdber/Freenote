import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { INSTANT_GAMING_URL } from '@/lib/constants';

interface InstantGamingBannerProps {
  width: number;
  height: number;
}

// Charte Instant Gaming (kit affilié) : anthracite + orange. Volontairement étrangère au violet/cyan
// de Freenote, pour que l'annonce se lise comme une annonce.
const ORANGE = '#ff5a1f';
const BG = '#1b1b1d';
const TEXT = '#f4f4f5';
const MUTED = '#a1a1aa';

// Visuels officiels du kit (320×450, recompressés en WebP). Les variantes avec armes à feu ont été
// écartées : le site s'adresse à des étudiants d'une école.
const VISUALS = ['/promo/ig-1.webp', '/promo/ig-2.webp', '/promo/ig-3.webp'];

const cta: SxProps<Theme> = {
  flexShrink: 0,
  px: 2,
  py: 0.75,
  borderRadius: 99,
  background: ORANGE,
  color: '#fff',
  fontWeight: 700,
  fontSize: 12.5,
  letterSpacing: '0.03em',
  transition: 'filter .2s ease',
};

/**
 * Annonce affiliée Instant Gaming. Le kit ne fournit que des visuels portrait 320×450 :
 * - emplacement haut (≥ 400 px, colonnes latérales) → le visuel entier, tel quel ;
 * - bandeau 728×90 → recadrage sur les personnages + accroche traduite + bouton.
 * `rel="sponsored"` : lien affilié, signal honnête pour les moteurs.
 */
export default function InstantGamingBanner({ width, height }: InstantGamingBannerProps) {
  const { t } = useTranslation();
  // Tiré une fois au montage : pas de changement de visuel à chaque re-render.
  const [src] = useState(() => VISUALS[Math.floor(Math.random() * VISUALS.length)]);
  const tall = height >= 400;
  const label = `${t('ad.ig.title')} — ${t('ad.ig.tagline')}`;

  const frame: SxProps<Theme> = {
    width: { xs: '100%', md: width },
    maxWidth: '100%',
    height,
    mx: 'auto',
    display: 'flex',
    borderRadius: 2,
    overflow: 'hidden',
    textDecoration: 'none',
    color: TEXT,
    transition: 'transform .2s ease, box-shadow .2s ease',
    '&:hover, &:focus-visible': { transform: 'translateY(-2px)', boxShadow: `0 8px 28px ${ORANGE}33` },
    '&:hover .ig-cta, &:focus-visible .ig-cta': { filter: 'brightness(1.12)' },
  };

  if (tall) {
    return (
      <Box component="a" href={INSTANT_GAMING_URL} target="_blank" rel="sponsored noopener" aria-label={label} sx={frame}>
        <Box component="img" src={src} alt="" sx={{ width: '100%', height: '100%', objectFit: 'contain', background: BG }} />
      </Box>
    );
  }

  return (
    <Box
      component="a"
      href={INSTANT_GAMING_URL}
      target="_blank"
      rel="sponsored noopener"
      aria-label={label}
      sx={{
        ...frame,
        alignItems: 'center',
        gap: { xs: 1.5, sm: 2.5 },
        pr: { xs: 1.5, sm: 2.5 },
        background: `linear-gradient(90deg, ${BG} 0%, #26262a 100%)`,
        border: `1px solid ${ORANGE}55`,
      } as SxProps<Theme>}
    >
      {/* Recadrage sur les personnages (logo et texte anglais du visuel hors champ). */}
      <Box
        aria-hidden="true"
        sx={{
          alignSelf: 'stretch',
          width: { xs: 96, sm: 150 },
          flexShrink: 0,
          backgroundImage: `linear-gradient(90deg, transparent 55%, ${BG}), url(${src})`,
          backgroundSize: 'cover, auto 225%',
          backgroundPosition: 'center, 50% 42%',
        }}
      />
      <Box sx={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
        <Typography sx={{ fontSize: { xs: 13, sm: 16 }, fontWeight: 800, lineHeight: 1.2 }}>
          {t('ad.ig.taglineStart')}{' '}
          <Box component="span" sx={{ color: ORANGE }}>{t('ad.ig.discount')}</Box>{' '}
          {t('ad.ig.taglineEnd')}
        </Typography>
        <Typography sx={{ fontSize: 11.5, color: MUTED, mt: 0.25, display: { xs: 'none', md: 'block' } }}>
          {t('ad.ig.points')}
        </Typography>
      </Box>
      <Box className="ig-cta" sx={{ ...cta, display: { xs: 'none', sm: 'block' } } as SxProps<Theme>}>
        {t('ad.ig.cta')} →
      </Box>
    </Box>
  );
}
