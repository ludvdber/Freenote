import { useMemo, useState } from 'react';
import {
  Box, Typography, TextField, Tooltip, FormControl, InputLabel, Select, MenuItem, ButtonBase, InputAdornment,
} from '@mui/material';
import { Search, Bolt, LocalPolice, HistoryEdu, Palette, ChevronRight } from '@mui/icons-material';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminSearchUsers, getSections } from '@/api/endpoints';
import GlassCard from '@/components/ui/GlassCard';
import UserAvatar from '@/components/common/UserAvatar';
import AdminUserSheet from './AdminUserSheet';
import type { User } from '@/types';
import * as s from './AdminUsers.styles';

type StatusFilter = '' | 'ADMIN' | 'STAFF' | 'VERIFIED' | 'UNVERIFIED';
const STATUS_FILTERS: StatusFilter[] = ['', 'ADMIN', 'STAFF', 'VERIFIED', 'UNVERIFIED'];

/** Statut principal d'un compte — un seul badge par ligne, du plus fort au plus faible. */
function statusOf(u: User): { key: 'ADMIN' | 'VERIFIED' | 'UNVERIFIED'; color: string } {
  if (u.role === 'ADMIN') return { key: 'ADMIN', color: 'secondary.main' };
  if (u.verified) return { key: 'VERIFIED', color: 'success.main' };
  return { key: 'UNVERIFIED', color: 'text.disabled' };
}

function matchesStatus(u: User, f: StatusFilter): boolean {
  switch (f) {
    case 'ADMIN': return u.role === 'ADMIN';
    case 'STAFF': return u.role === 'ADMIN' || !!u.moderator || !!u.editor;
    case 'VERIFIED': return u.verified;
    case 'UNVERIFIED': return !u.verified;
    default: return true;
  }
}

/**
 * Liste des comptes : elle ne sert qu'à LIRE et à trouver. Toute action (rôle, privilèges,
 * suppression, bannissement) vit dans la fiche latérale ouverte au clic — plus de rangée de neuf
 * icônes sans libellé où « bannir » côtoyait « confiance ».
 */
export default function AdminUsers() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState<number | ''>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('');
  const [sheetUserId, setSheetUserId] = useState<number | null>(null);

  const { data: sections = [] } = useQuery({ queryKey: ['sections'], queryFn: getSections });
  const { data: users, isLoading } = useQuery({
    queryKey: ['admin-users', query, sectionFilter],
    queryFn: () => adminSearchUsers(query, 100, sectionFilter === '' ? undefined : sectionFilter),
  });

  const visible = useMemo(() => (users ?? []).filter((u) => matchesStatus(u, statusFilter)), [users, statusFilter]);
  // La fiche lit l'objet À JOUR de la liste : après un interrupteur, l'invalidation de
  // ['admin-users'] rafraîchit la ligne ET la fiche d'un seul coup.
  const sheetUser = users?.find((u) => u.id === sheetUserId);

  const roleIcons = (u: User) => [
    u.moderator && { key: 'moderator', icon: <LocalPolice fontSize="small" />, color: 'warning.main' },
    u.editor && { key: 'editor', icon: <HistoryEdu fontSize="small" />, color: 'info.main' },
    u.trusted && { key: 'trust', icon: <Bolt fontSize="small" />, color: 'primary.main' },
    u.lifetimeSupporter && { key: 'palettes', icon: <Palette fontSize="small" />, color: 'secondary.main' },
  ].filter(Boolean) as { key: string; icon: React.ReactNode; color: string }[];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Typography variant="h6" sx={{ fontWeight: 700 }}>
        {t('admin.users.title')}
      </Typography>

      <Box sx={s.toolbar}>
        <TextField
          size="small"
          placeholder={t('admin.users.searchPlaceholder')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          sx={s.search}
          slotProps={{
            input: { startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> },
            htmlInput: { 'aria-label': t('admin.users.searchPlaceholder') },
          }}
        />
        <FormControl size="small" sx={s.filter}>
          <InputLabel>{t('admin.users.sectionFilter')}</InputLabel>
          <Select<number | ''>
            value={sectionFilter}
            label={t('admin.users.sectionFilter')}
            onChange={(e) => setSectionFilter(e.target.value === '' ? '' : Number(e.target.value))}
          >
            <MenuItem value="">{t('admin.users.sectionAll')}</MenuItem>
            {sections.map((sec) => (
              <MenuItem key={sec.id} value={sec.id}>{sec.name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={s.filter}>
          <InputLabel>{t('admin.users.statusFilter')}</InputLabel>
          <Select<StatusFilter>
            value={statusFilter}
            label={t('admin.users.statusFilter')}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          >
            {STATUS_FILTERS.map((f) => (
              <MenuItem key={f || 'all'} value={f}>{t(`admin.users.status.${f || 'ALL'}`)}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {!isLoading && (
        <Typography variant="body2" color="text.secondary">
          {t('admin.users.count', { count: visible.length })}
        </Typography>
      )}

      <GlassCard sx={s.list}>
        <Box sx={s.headerRow} aria-hidden="true">
          <Box sx={{ width: 36 }} />
          <Typography sx={s.headerCell}>{t('admin.users.colUser')}</Typography>
          <Typography sx={s.headerCell}>{t('admin.users.colSection')}</Typography>
          <Typography sx={{ ...s.headerCell as object, textAlign: 'right' }}>XP</Typography>
          <Typography sx={s.headerCell}>{t('admin.users.colStatus')}</Typography>
          <Typography sx={s.headerCell}>{t('admin.users.colRoles')}</Typography>
          <Box />
        </Box>

        {isLoading && <Typography color="text.secondary" sx={{ p: 3 }}>{t('common.loading')}</Typography>}
        {!isLoading && !visible.length && (
          <Typography color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>{t('admin.users.empty')}</Typography>
        )}

        {visible.map((u) => {
          const status = statusOf(u);
          const icons = roleIcons(u);
          return (
            <ButtonBase
              key={u.id}
              sx={s.row}
              onClick={() => setSheetUserId(u.id)}
              aria-label={t('admin.users.openSheet', { username: u.username })}
            >
              <UserAvatar username={u.username} url={u.avatarUrl} size={36} />

              <Box sx={s.nameCell}>
                <Typography variant="body2" sx={{ fontWeight: 700, ...s.ellipsis as object }}>{u.displayName}</Typography>
                <Typography variant="caption" color="text.secondary" component="div" sx={s.ellipsis}>
                  @{u.username}
                  {u.discord && u.discord !== u.username ? ` · Discord ${u.discord}` : ''}
                </Typography>
              </Box>

              <Typography variant="body2" color="text.secondary" sx={{ ...s.desktopOnly as object, ...s.ellipsis as object }}>
                {u.sectionName ?? '—'}
              </Typography>

              <Typography variant="body2" className="mono" sx={s.xpCell}>{u.xp}</Typography>

              <Box sx={s.statusCell}>
                <Box sx={s.dot(status.color)} aria-hidden="true" />
                <Typography variant="body2" sx={{ whiteSpace: 'nowrap' }}>{t(`admin.users.status.${status.key}`)}</Typography>
              </Box>

              <Box sx={s.roleIcons}>
                {icons.map((ic) => (
                  <Tooltip key={ic.key} title={t(`admin.users.toggles.${ic.key}`)}>
                    <Box component="span" sx={{ color: ic.color, display: 'flex' }}>{ic.icon}</Box>
                  </Tooltip>
                ))}
              </Box>

              <ChevronRight sx={s.chevron} aria-hidden="true" />
            </ButtonBase>
          );
        })}
      </GlassCard>

      <AdminUserSheet userId={sheetUserId} user={sheetUser} onClose={() => setSheetUserId(null)} />
    </Box>
  );
}
