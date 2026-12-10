import { useState, type ReactNode } from 'react';
import {
  Box, Typography, Button, Switch, TextField, FormControl, Select, MenuItem, Alert,
} from '@mui/material';
import { Bolt, LocalPolice, HistoryEdu, Palette, DeleteForever, Block } from '@mui/icons-material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  adminTrustUser, adminUntrustUser, adminGrantModerator, adminRevokeModerator, adminGrantEditor,
  adminRevokeEditor, adminGrantLifetimePalettes, adminRevokeLifetimePalettes, adminUpdateUserRole,
  adminDeleteUser, adminBanUser,
} from '@/api/endpoints';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { useAuthStore } from '@/stores/useAuthStore';
import { extractApiError } from '@/lib/utils';
import type { User } from '@/types';
import * as s from './AdminUsers.styles';

type Role = 'USER' | 'VERIFIED' | 'ADMIN';
const ROLES: Role[] = ['USER', 'VERIFIED', 'ADMIN'];

function ToggleRow({ icon, color, label, desc, checked, disabled, onChange }: {
  icon: ReactNode; color: string; label: string; desc: string; checked: boolean; disabled: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <Box sx={s.toggleRow}>
      <Box sx={s.toggleIcon(checked ? color : 'text.disabled')} aria-hidden="true">{icon}</Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{label}</Typography>
        <Typography variant="caption" color="text.secondary">{desc}</Typography>
      </Box>
      <Switch
        checked={checked}
        disabled={disabled}
        onChange={(_, v) => onChange(v)}
        slotProps={{ input: { 'aria-label': label } }}
      />
    </Box>
  );
}

/**
 * Gestion d'un compte dans la fiche : accès (rôle), privilèges (interrupteurs libellés) et zone
 * dangereuse séparée. Remplace la rangée de neuf icônes sans libellé de l'ancienne liste.
 */
export default function AdminUserManage({ user, onRemoved }: { user: User; onRemoved: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const myId = useAuthStore((st) => st.user?.id);
  const isSelf = myId === user.id;

  const [error, setError] = useState('');
  const [roleCandidate, setRoleCandidate] = useState<Role | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmBan, setConfirmBan] = useState(false);
  const [banReason, setBanReason] = useState('');

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-users'] });
    // Un admin qui se modifie lui-même (palettes) doit voir son propre profil suivre.
    if (isSelf) qc.invalidateQueries({ queryKey: ['me'] });
  };
  const onError = (e: unknown) => setError(extractApiError(e));

  const toggleMut = useMutation({
    mutationFn: ({ grant, revoke, on }: { grant: (id: number) => Promise<unknown>; revoke: (id: number) => Promise<unknown>; on: boolean }) =>
      (on ? grant : revoke)(user.id),
    onSuccess: refresh,
    onError,
  });
  const roleMut = useMutation({
    mutationFn: (role: Role) => adminUpdateUserRole(user.id, role),
    onSuccess: () => { refresh(); setRoleCandidate(null); },
    onError: (e) => { onError(e); setRoleCandidate(null); },
  });
  const deleteMut = useMutation({
    mutationFn: () => adminDeleteUser(user.id),
    onSuccess: () => { setConfirmDelete(false); refresh(); onRemoved(); },
    onError,
  });
  const banMut = useMutation({
    mutationFn: () => adminBanUser(user.id, banReason.trim() || undefined),
    onSuccess: () => { setConfirmBan(false); setBanReason(''); refresh(); onRemoved(); },
    onError,
  });

  // L'accès réel découle du drapeau `verified` (c'est lui qui ouvre ROLE_VERIFIED) : un compte
  // vérifié dont le rôle stocké serait resté USER (données anciennes, seed) s'affiche « vérifié »,
  // comme dans la liste — jamais deux vérités sur le même écran.
  const role: Role = user.role === 'ADMIN' ? 'ADMIN' : user.verified ? 'VERIFIED' : 'USER';
  const busy = toggleMut.isPending || roleMut.isPending;

  const toggles = [
    { key: 'trust', on: !!user.trusted, icon: <Bolt />, color: 'primary.main', grant: adminTrustUser, revoke: adminUntrustUser },
    { key: 'moderator', on: !!user.moderator, icon: <LocalPolice />, color: 'warning.main', grant: adminGrantModerator, revoke: adminRevokeModerator },
    { key: 'editor', on: !!user.editor, icon: <HistoryEdu />, color: 'info.main', grant: adminGrantEditor, revoke: adminRevokeEditor },
    { key: 'palettes', on: user.lifetimeSupporter, icon: <Palette />, color: 'secondary.main', grant: adminGrantLifetimePalettes, revoke: adminRevokeLifetimePalettes },
  ] as const;

  return (
    <>
      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}

      <Box component="section">
        <Typography sx={s.sectionTitle}>{t('admin.users.sectionAccess')}</Typography>
        <FormControl size="small" fullWidth>
          <Select
            value={role}
            disabled={isSelf || busy}
            inputProps={{ 'aria-label': t('admin.users.role') }}
            onChange={(e) => {
              const next = e.target.value as Role;
              if (next !== role) setRoleCandidate(next);
            }}
          >
            {ROLES.map((r) => (
              <MenuItem key={r} value={r}>{t(`admin.users.roles.${r}`)}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
          {isSelf ? t('admin.users.selfGuard') : t(`admin.users.roleHelp.${role}`)}
        </Typography>
      </Box>

      <Box component="section">
        <Typography sx={s.sectionTitle}>{t('admin.users.sectionPrivileges')}</Typography>
        {toggles.map((tg) => (
          <ToggleRow
            key={tg.key}
            icon={tg.icon}
            color={tg.color}
            label={t(`admin.users.toggles.${tg.key}`)}
            desc={t(`admin.users.toggles.${tg.key}Desc`)}
            checked={tg.on}
            disabled={busy}
            onChange={(on) => toggleMut.mutate({ grant: tg.grant, revoke: tg.revoke, on })}
          />
        ))}
      </Box>

      {!isSelf && (
        <Box component="section">
          <Typography sx={{ ...s.sectionTitle as object, color: 'error.main' }}>{t('admin.users.sectionDanger')}</Typography>
          <Box sx={s.dangerZone}>
            <Box sx={s.dangerRow}>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{t('admin.users.deleteTitle')}</Typography>
                <Typography variant="caption" color="text.secondary">{t('admin.users.deleteDesc')}</Typography>
              </Box>
              <Button size="small" variant="outlined" color="error" startIcon={<DeleteForever />}
                      onClick={() => setConfirmDelete(true)} sx={{ flexShrink: 0 }}>
                {t('common.delete')}
              </Button>
            </Box>
            <Box sx={s.dangerRow}>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{t('admin.users.banTitle')}</Typography>
                <Typography variant="caption" color="text.secondary">{t('admin.users.banDesc')}</Typography>
              </Box>
              <Button size="small" variant="contained" color="error" startIcon={<Block />}
                      onClick={() => setConfirmBan(true)} sx={{ flexShrink: 0 }}>
                {t('admin.users.ban')}
              </Button>
            </Box>
          </Box>
        </Box>
      )}

      <ConfirmDialog
        open={roleCandidate !== null}
        title={t('admin.users.roleTitle')}
        message={
          `${t('admin.users.roleConfirm', { username: user.username, role: roleCandidate ? t(`admin.users.roles.${roleCandidate}`) : '' })}`
          + (roleCandidate === 'USER' ? ` ${t('admin.users.roleConfirmUnverify')}` : '')
        }
        confirmLabel={t('common.confirm')}
        confirmColor="warning"
        loading={roleMut.isPending}
        onConfirm={() => roleCandidate && roleMut.mutate(roleCandidate)}
        onClose={() => setRoleCandidate(null)}
      />

      <ConfirmDialog
        open={confirmDelete}
        title={t('admin.users.deleteTitle')}
        message={t('admin.users.deleteConfirm', { username: user.username })}
        confirmLabel={t('common.confirm')}
        confirmColor="error"
        loading={deleteMut.isPending}
        onConfirm={() => deleteMut.mutate()}
        onClose={() => setConfirmDelete(false)}
      />

      <ConfirmDialog
        open={confirmBan}
        title={t('admin.users.banTitle')}
        message={
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0.5 }}>
            <span>{t('admin.users.banConfirm', { username: user.username })}</span>
            <TextField
              size="small"
              fullWidth
              multiline
              minRows={2}
              label={t('admin.users.banReasonLabel')}
              value={banReason}
              onChange={(e) => setBanReason(e.target.value.slice(0, 1000))}
              helperText={t('admin.users.banReasonHint')}
            />
          </Box>
        }
        confirmLabel={t('admin.users.ban')}
        confirmColor="error"
        loading={banMut.isPending}
        onConfirm={() => banMut.mutate()}
        onClose={() => { setConfirmBan(false); setBanReason(''); }}
      />
    </>
  );
}
