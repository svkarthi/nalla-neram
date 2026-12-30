import type { CivilDate } from '../astro/time';
import type { SpecialId } from '../astro/specialDays';
import type { NavigatorScreenParams } from '@react-navigation/native';

import type { PadhigamStackParamList } from '../../features/padhigam/navigation/types';

export type ReadingProfile = { birthRashi: number; birthNakshatra: number | null };

export type RootStackParamList = {
  Home: undefined;
  Settings: undefined;
  Profile: undefined;
  Rulebook: { section?: string } | undefined;
  Glossary: { query?: string } | undefined;
  Search: undefined;
  AllTools: undefined;
  Vastu: { screen?: string } | undefined;
  NallaNeram: { date?: CivilDate; requestId?: number; festival?: SpecialId } | undefined;
  NallaNaal: { reading?: ReadingProfile; date?: CivilDate; initialFilter?: 'all' | 'good' | 'muhurtham' | 'viratham' | 'holidays' } | undefined;
  RasiPalan: { reading: ReadingProfile } | undefined;
  Porutham: { weddingDate: CivilDate; venueId: string } | undefined;
  BirthStar: undefined;
  TamilDateFinder: { star: number; tamilMonth: number } | undefined;
  Numerology: undefined;
  Padhigam: NavigatorScreenParams<PadhigamStackParamList> | undefined;
};
