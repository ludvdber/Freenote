import { useState } from 'react';
import {
  Box, Typography, Button, Chip, Alert, Drawer, IconButton,
} from '@mui/material';
import { Close, ReceiptLong } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  cancelVerificationCode, clearUserRateLimits, getUserSupport, resetVerificationAttempts, sendOnboardingReminder,
} from '@/api/endpoints';
import { extractApiError, formatRelativeDate } from '@/lib/utils';
import UserAvatar from '@/components/common/UserAvatar';
import type { User } from '@/types';
import AdminUserManage from './AdminUserManage';
import * as st from './AdminUsers.styles';

const MAX_CODE_ATTEMPTS = 5;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={st.infoRow}>
      <Typography variant="body2" color="text.secondary" sx={st.infoLabel}>{label}</Typography>
      <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

/**
 * Fiche d'un compte, en panneau latéral. Avec {@code user} (ouverte depuis la liste Utilisateurs),
 * elle porte TOUTE la gestion du compte — rôle, privilèges, zone dangereuse — pour que la liste ne
 * serve qu'à lire. Toujours : le bloc « support » (où en est l'inscription, ce qui la bloque, et les
 * déblocages : annuler le code, remettre les essais, lever les limites).
 */
export default function AdminUserSheet({ userId, user, onClose }: {
  userId: number | null;
  user?: User;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [feedback, setFeedback] = useState<{ severity: 'success' | 'error'; text: string } | null>(null);

  const { data: s, isLoading } = useQuery({
    queryKey: ['admin-user-support', userId],
    queryFn: () => getUserSupport(userId!),
    enabled: userId !== null,
  });

  const done = (text: string) => {
    setFeedback({ severity: 'success', text });
    qc.invalidateQueries({ queryKey: ['admin-user-support', userId] });
    qc.invalidateQueries({ queryKey: ['admin-attention'] });
  };
  const fail = (e: unknown) => setFeedback({ severity: 'error', text: extractApiError(e) });

  const cancelMut = useMutation({
    mutationFn: cancelVerificationCode, onSuccess: () => done(t('admin.sheet.codeCancelled')), onError: fail,
  });
  const attemptsMut = useMutation({
    mutationFn: resetVerificationAttempts, onSuccess: () => done(t('admin.sheet.attemptsReset')), onError: fail,
  });
  const limitsMut = useMutation({
    mutationFn: clearUserRateLimits, onSuccess: () => done(t('admin.sheet.limitsCleared')), onError: fail,
  });
  const remindMut = useMutation({
    mutationFn: sendOnboardingReminder,
    onSuccess: (result) => {
      if (result === 'SENT') done(t('admin.attention.remindSENT'));
      else setFeedback({ severity: 'error', text: t(`admin.attention.remind${result}`) });
    },
    onError: fail,
  });

  const close = () => {
    setFeedback(null);
    onClose();
  };
  const when = (date: string) => formatRelativeDate(date, i18n.language);
  const busy = cancelMut.isPending || attemptsMut.isPending || limitsMut.isPending || remindMut.isPending;

  const step = !s ? '' : s.verified
    ? t('admin.sheet.stepDone')
    : !s.usernameChosen ? t('admin.attention.stepUsername')
      : s.pendingCode ? t('admin.sheet.stepCode')
        : t('admin.sheet.stepEmail');

  return (
    <Drawer anchor="right" open={userId !== null} onClose={close} slotProps={{ paper: { sx: st.drawerPaper } }}>
      <Box sx={st.sheetHeader}>
        <UserAvatar username={user?.username ?? s?.username ?? '?'} url={user?.avatarUrl ?? null} size={48} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2, ...st.ellipsis as object }}>
            {user?.displayName ?? s?.username ?? t('admin.sheet.title')}
          </Typography>
          {user && (
            <Typography variant="body2" color="text.secondary" sx={st.ellipsis}>
              @{user.username}
              {user.sectionName ? ` · ${user.sectionName}` : ''}
              {` · ${t('admin.users.xp', { xp: user.xp })}`}
            </Typography>
          )}
        </Box>
        <IconButton onClick={close} aria-label={t('common.close')}><Close /></IconButton>
      </Box>

      <Box sx={st.sheetBody}>
        {feedback && (
          <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>{feedback.text}</Alert>
        )}
        {user && <AdminUserManage key={user.id} user={user} onRemoved={close} />}

        <Box component="section">
          <Typography sx={st.sectionTitle}>{t('admin.users.sectionSupport')}</Typography>
        {isLoading && <Typography color="text.secondary">{t('common.loading')}</Typography>}
        {s && (
          <>
            <Row label={t('admin.sheet.joined')}>
              <Typography variant="body2">{when(s.createdAt)}</Typography>
            </Row>
            <Row label={t('admin.sheet.lastLogin')}>
              <Typography variant="body2">{s.lastLoginAt ? when(s.lastLoginAt) : t('admin.sheet.noLogin')}</Typography>
            </Row>
            <Row label={t('admin.sheet.step')}>
              <Chip size="small" color={s.verified ? 'success' : 'warning'} label={step} />
              {!s.termsAccepted && s.verified && (
                <Chip size="small" variant="outlined" label={t('admin.sheet.termsPending')} sx={{ ml: 1 }} />
              )}
            </Row>
            <Row label={t('admin.sheet.lastEmail')}>
              {s.lastEmailEvent ? (
                <Typography variant="body2">
                  {t(`admin.activity.types.${s.lastEmailEvent}`)} · {when(s.lastEmailEventAt!)}
                  <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    {s.lastEmailMessage}
                  </Typography>
                </Typography>
              ) : (
                <Typography variant="body2" color="text.secondary">{t('admin.attention.stepNoCode')}</Typography>
              )}
            </Row>

            <Row label={t('admin.sheet.code')}>
              {s.pendingCode ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'flex-start' }}>
                  <Typography variant="body2">
                    {t('admin.sheet.codePending', {
                      minutes: Math.max(1, Math.ceil(s.pendingCode.expiresInSeconds / 60)),
                      attempts: s.pendingCode.attempts,
                      max: MAX_CODE_ATTEMPTS,
                    })}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button size="small" variant="outlined" color="warning" disabled={busy}
                            onClick={() => cancelMut.mutate(s.id)}>
                      {t('admin.sheet.cancelCode')}
                    </Button>
                    {s.pendingCode.attempts > 0 && (
                      <Button size="small" variant="outlined" disabled={busy} onClick={() => attemptsMut.mutate(s.id)}>
                        {t('admin.sheet.resetAttempts')}
                      </Button>
                    )}
                  </Box>
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">{t('admin.sheet.noCode')}</Typography>
              )}
            </Row>

            <Row label={t('admin.sheet.limits')}>
              {s.rateLimits.length ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, alignItems: 'flex-start' }}>
                  {s.rateLimits.map((l) => (
                    <Typography key={l.endpoint} variant="body2">
                      <span className="mono">{l.endpoint}</span>
                      {' · '}
                      {t('admin.sheet.limitLine', {
                        count: l.count, minutes: Math.max(1, Math.ceil(l.retryAfterSeconds / 60)),
                      })}
                    </Typography>
                  ))}
                  <Button size="small" variant="outlined" disabled={busy} onClick={() => limitsMut.mutate(s.id)}>
                    {t('admin.sheet.clearLimits')}
                  </Button>
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">{t('admin.sheet.noLimits')}</Typography>
              )}
            </Row>
          </>
        )}
        </Box>
      </Box>

      <Box sx={st.sheetFooter}>
        {s && !s.verified && s.discordLinked && (
          <Button disabled={s.reminded || busy} onClick={() => remindMut.mutate(s.id)}>
            {s.reminded ? t('admin.attention.reminded') : t('admin.attention.remind')}
          </Button>
        )}
        {s && (
          <Button startIcon={<ReceiptLong />}
                  onClick={() => { close(); navigate(`/admin?pane=logs&q=${encodeURIComponent(s.username)}`); }}>
            {t('admin.attention.journal')}
          </Button>
        )}
      </Box>
    </Drawer>
  );
}
