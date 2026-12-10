import type { SxProps, Theme } from '@mui/material';

type Sx = SxProps<Theme>;

const divider = (t: Theme) => (t.palette.mode === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)');

export const toolbar: Sx = { display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' };
export const search: Sx = { flex: 1, minWidth: 220 };
export const filter: Sx = { minWidth: 150, flex: { xs: '1 1 0', md: '0 0 200px' } };

/** Conteneur unique : les lignes sont séparées par un filet, pas une carte chacune. */
export const list: Sx = { p: 0, overflow: 'hidden' };

export const row: Sx = {
  display: 'grid',
  gridTemplateColumns: { xs: 'auto 1fr auto', md: 'auto minmax(0,1.6fr) minmax(0,1.2fr) 90px 150px 110px 24px' },
  alignItems: 'center',
  columnGap: 2,
  width: '100%',
  px: 2,
  py: 1.25,
  textAlign: 'left',
  borderBottom: (t) => `1px solid ${divider(t)}`,
  transition: 'background-color .15s',
  '&:last-of-type': { borderBottom: 'none' },
  '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' },
};

export const headerRow: Sx = {
  ...row as object,
  display: { xs: 'none', md: 'grid' },
  py: 1,
  cursor: 'default',
  '&:hover, &.Mui-focusVisible': { bgcolor: 'transparent' },
};

export const headerCell: Sx = {
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: '.06em',
  textTransform: 'uppercase',
  color: 'text.secondary',
};

export const nameCell: Sx = { minWidth: 0 };
export const ellipsis: Sx = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
export const desktopOnly: Sx = { display: { xs: 'none', md: 'block' } };
export const xpCell: Sx = { display: { xs: 'none', md: 'block' }, textAlign: 'right' };

export const statusCell: Sx = { display: 'flex', alignItems: 'center', gap: 0.75, justifyContent: { xs: 'flex-end', md: 'flex-start' } };
export const roleIcons: Sx = { display: { xs: 'none', md: 'flex' }, gap: 0.5, alignItems: 'center' };
export const chevron: Sx = { display: { xs: 'none', md: 'block' }, color: 'text.secondary' };

/** Point coloré du statut — la couleur n'est jamais le seul signal (le libellé suit). */
export const dot = (color: string): Sx => ({
  width: 8,
  height: 8,
  borderRadius: '50%',
  bgcolor: color,
  flexShrink: 0,
});

// ---------------------------------------------------------------------------------- fiche

export const drawerPaper: Sx = {
  width: { xs: '100%', sm: 480 },
  backgroundColor: 'background.default',
  backgroundImage: 'none',
  backdropFilter: 'none',
  borderLeft: (t) => `1px solid ${divider(t)}`,
};

export const sheetHeader: Sx = {
  display: 'flex',
  alignItems: 'center',
  gap: 2,
  px: 3,
  py: 2.5,
  borderBottom: (t) => `1px solid ${divider(t)}`,
};

export const sheetBody: Sx = { px: 3, py: 2.5, display: 'flex', flexDirection: 'column', gap: 3, overflowY: 'auto', flex: 1 };

export const sheetFooter: Sx = {
  display: 'flex',
  gap: 1,
  flexWrap: 'wrap',
  justifyContent: 'flex-end',
  px: 3,
  py: 1.5,
  borderTop: (t) => `1px solid ${divider(t)}`,
};

export const sectionTitle: Sx = {
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: '.08em',
  textTransform: 'uppercase',
  color: 'text.secondary',
  mb: 1,
};

/** Interrupteur libellé : titre + description à gauche, switch à droite. */
export const toggleRow: Sx = {
  display: 'flex',
  alignItems: 'center',
  gap: 1.5,
  py: 1,
  '& + &': { borderTop: (t: Theme) => `1px solid ${divider(t)}` },
};

export const toggleIcon = (color: string): Sx => ({ color, display: 'flex', flexShrink: 0 });

export const dangerZone: Sx = {
  border: (t) => `1px solid ${t.palette.error.main}55`,
  borderRadius: 2,
  p: 2,
  display: 'flex',
  flexDirection: 'column',
  gap: 1.5,
};

export const dangerRow: Sx = { display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'space-between' };

export const infoRow: Sx = { display: 'flex', gap: 2, py: 0.5 };
export const infoLabel: Sx = { width: 140, flexShrink: 0 };
