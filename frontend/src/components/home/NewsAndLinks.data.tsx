import type { ReactNode } from 'react';
import { ISFCE_MAIL_URL, ISFCE_MAIL_GUIDE_URL } from '@/lib/constants';
import {
  School,
  Description,
  Email,
  Schedule,
  Assignment,
  Work,
  BusinessCenter,
  MenuBook,
  Lightbulb,
  HelpOutlined,
} from '@mui/icons-material';

export interface MainLink {
  key: string;
  icon: ReactNode;
  color: string;
  url: string;
}

export interface SecondaryLink {
  key: string;
  icon: ReactNode;
  url: string;
}

// URLs from https://www.isfce.org (verified 2026-04-11 ; mail passé sur Microsoft 365 le 2026-12-10)
export const MAIN_LINKS: MainLink[] = [
  { key: 'moodle', icon: <School />, color: '#f59e0b', url: 'https://moodle.isfce.be' },
  { key: 'bulletin', icon: <Description />, color: '#3b82f6', url: 'https://www.isfce.org/Utilitaire/Resu/' },
  { key: 'mail', icon: <Email />, color: '#00d2ff', url: ISFCE_MAIL_URL },
];

export const SECONDARY_LINKS: SecondaryLink[] = [
  { key: 'mailGuide', icon: <HelpOutlined />, url: ISFCE_MAIL_GUIDE_URL },
  { key: 'horaires', icon: <Schedule />, url: 'https://www.isfce.org/index.php?pg=horaires' },
  { key: 'tfe', icon: <Assignment />, url: 'https://www.isfce.org/Utilitaire/SujetMemoire/' },
  { key: 'stages', icon: <Work />, url: 'https://www.isfce.org/index.php?pg=offres_stages' },
  { key: 'emplois', icon: <BusinessCenter />, url: 'https://www.isfce.org/index.php?pg=offres_emplois' },
  { key: 'anciensTfe', icon: <MenuBook />, url: 'https://www.isfce.org/Utilitaire/Bibliothèque/' },
  { key: 'aideReussite', icon: <Lightbulb />, url: 'https://form.jotform.com/lisfce/retourlisteateliers' },
];
