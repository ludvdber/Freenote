import { useEffect, useRef, useState } from 'react';
import { Box, Typography, Fade, Link as MuiLink } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/stores/useAuthStore';
import { useKofiLinkProps } from '@/stores/useKofiDialogStore';
import { ADSENSE_CLIENT, ADSENSE_SLOT } from '@/lib/constants';
import PromoBanner from './PromoBanner';
import InstantGamingBanner from './InstantGamingBanner';

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

interface AdBannerProps {
  width?: number;
  height?: number;
}

/**
 * Renders a real Google AdSense unit when a slot id is configured (VITE_ADSENSE_SLOT), else one of
 * two rotating banners: the Accio Launcher self-promo or the Instant Gaming affiliate banner
 * (AdSense refused the site). Returns `null` for Ko-fi supporters so the
 * surrounding layout collapses instead of leaving a reserved empty slot. EEA consent is enforced by
 * Google's certified CMP (Consent Mode v2, loaded by adsbygoogle.js) — not by this component.
 */
export default function AdBanner({ width = 728, height = 90 }: AdBannerProps) {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  // Le lien Ko-fi du disclaimer passe par le dialog global (code « FN-… » pour un vérifié).
  const kofiProps = useKofiLinkProps();
  // Deux annonceurs en rotation : Accio Launcher (auto-promo) et Instant Gaming (affilié). Tiré au
  // montage, donc stable tant que l'emplacement reste affiché.
  const [affiliate] = useState(() => Math.random() < 0.5);

  if (user?.supporter) return null;

  if (ADSENSE_SLOT) return <AdsenseUnit width={width} height={height} />;

  return (
    <Fade in timeout={600}>
      <Box sx={{ textAlign: 'center' }}>
        {affiliate
          ? <InstantGamingBanner width={width} height={height} />
          // Le format portrait (colonnes latérales) est taillé pour le visuel Instant Gaming ;
          // Accio garde son rectangle 300×250, le reste de la réserve reste vide en bas de colonne.
          : <PromoBanner width={width} height={Math.min(height, 250)} />}
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block', opacity: 0.5, fontSize: 10 }}>
          {t(affiliate ? 'ad.disclaimerAffiliate' : 'ad.disclaimer')}{' '}
          <MuiLink
            {...kofiProps}
            sx={{ fontSize: 'inherit', opacity: 1 }}
          >
            Ko-fi ☕
          </MuiLink>
        </Typography>
      </Box>
    </Fade>
  );
}

/**
 * One real AdSense display unit. The wrapping AdSlot already reserves `minHeight` so the push causes
 * no layout shift. The push is guarded against React Strict-Mode double-invoke; a failure (script
 * blocked / not ready) leaves the reserved space empty rather than throwing.
 * Responsive: `width` is a MAX width — on a 390 px phone the unit shrinks to the viewport instead of
 * overflowing (a fixed 728 px <ins> would force a horizontal scroll on mobile).
 */
function AdsenseUnit({ width, height }: { width: number; height: number }) {
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true;
    } catch {
      /* AdSense not ready or blocked by an ad blocker — keep the empty reserved slot */
    }
  }, []);

  return (
    <ins
      className="adsbygoogle"
      style={{ display: 'block', width: '100%', maxWidth: width, height, marginLeft: 'auto', marginRight: 'auto' }}
      data-ad-client={ADSENSE_CLIENT}
      data-ad-slot={ADSENSE_SLOT}
      data-full-width-responsive="true"
    />
  );
}
