import type { IconName } from '@core/components/ui';
import type { Bilingual } from '@core/i18n';
import type { FacingDirection } from './entrances';
import type { RoomId } from './rooms';

export type ChecklistItem = {
  id: string;
  icon: IconName;
  title: Bilingual;
  check: Bilingual;
  tip: Bilingual;
  /** Optional room guide shortcut. */
  roomId?: RoomId;
  /** Opens EntranceFinder pre-selected to the active facing. */
  isEntrance?: boolean;
};

const pair = (ta: string, en: string): Bilingual => ({ ta, en });

const ENTRANCE_CHECK: Record<FacingDirection, ChecklistItem> = {
  E: {
    id: 'entrance',
    icon: 'door-open',
    title: pair('தலைவாசல் (கிழக்கு)', 'Main entrance (East)'),
    check: pair('E3 (ஜெயந்தன்) அல்லது E4 (இந்திரன்) — வடகிழக்குப் பக்கமாக உள்ளதா?', 'Is the door near E3 (Jayanta) or E4 (Indra) — slightly toward NE?'),
    tip: pair('வடகிழக்கு/தென்கிழக்கு மூலை ஓரங்களில் வாசல் இல்லாமல் நடுப்பகுதியை ஒட்டி இருக்க வேண்டும்.', 'Avoid extreme NE or SE corner doors; prefer the inner auspicious padas.'),
    isEntrance: true,
  },
  N: {
    id: 'entrance',
    icon: 'door-open',
    title: pair('தலைவாசல் (வடக்கு)', 'Main entrance (North)'),
    check: pair('N3 (முக்கியன்), N4 (பல்லாடன்) அல்லது N5 (சோமன்) பகுதியில் உள்ளதா?', 'Is the door placed in N3 (Mukhya), N4 (Bhallata), or N5 (Soma)?'),
    tip: pair('வடமேற்கு மூலையைத் தவிர்த்து, வடக்குச் சுவரின் மையம்–வடகிழக்குப் பகுதியில் இருப்பது சிறப்பு.', 'Avoid the NW corner; positions near center toward NE are strongest.'),
    isEntrance: true,
  },
  S: {
    id: 'entrance',
    icon: 'door-open',
    title: pair('தலைவாசல் (தெற்கு)', 'Main entrance (South)'),
    check: pair('தென்கிழக்குப் பக்கமான S3 (விததன்) அல்லது S4 (க்ருஹக்ஷதன்) பகுதியில் உள்ளதா?', 'Is the door toward the SE side at S3 (Vitatha) or S4 (Grihakshata)?'),
    tip: pair('தெற்கு பார்த்த வீடுகளில் தென்மேற்குப் பக்க வாசல் (S5–S8) தவிர்க்கப்பட வேண்டும்.', 'For South-facing homes, strictly avoid doors on the SW half (S5–S8).'),
    isEntrance: true,
  },
  W: {
    id: 'entrance',
    icon: 'door-open',
    title: pair('தலைவாசல் (மேற்கு)', 'Main entrance (West)'),
    check: pair('W3 (புஷ்பதந்தன்) அல்லது W4 (வருணன்) பகுதியில் உள்ளதா?', 'Is the door placed at W3 (Pushpadanta) or W4 (Varuna)?'),
    tip: pair('தென்மேற்கு மூலையை (W1–W2) தவிர்த்து, நடுப்பகுதியை ஒட்டி அமைந்திருப்பது நலம்.', 'Avoid the SW corner (W1–W2); center-aligned W3–W4 is preferred.'),
    isEntrance: true,
  },
};

const COMMON_CHECKS: ChecklistItem[] = [
  {
    id: 'kitchen',
    icon: 'stove',
    title: pair('சமையலறை (Kitchen)', 'Kitchen'),
    check: pair('தென்கிழக்கு (அக்னி) அல்லது வடமேற்கு (வாயு) பகுதியில் உள்ளதா?', 'Is it in the Southeast (Agni) or Northwest (Vayu) corner?'),
    tip: pair('சமைக்கும்போது கிழக்கு நோக்கி நிற்க வசதியாக இருப்பது சிறப்பு; வடகிழக்கு/தென்மேற்கு தவிர்க்கவும்.', 'Facing East while cooking is ideal; avoid NE or SW kitchens.'),
    roomId: 'kitchen',
  },
  {
    id: 'master',
    icon: 'bed-king-outline',
    title: pair('முதன்மை படுக்கையறை', 'Master bedroom'),
    check: pair('தென்மேற்கு (நைருதி) பகுதியில் அமைந்துள்ளதா?', 'Is it located in the Southwest (Nairuthi) zone?'),
    tip: pair('வடகிழக்கில் முதன்மை படுக்கையறை இல்லாதிருப்பது நல்லது; தெற்கு அல்லது கிழக்குத் தலை வைத்துத் தூங்கலாம்.', 'Avoid NE master bedrooms; sleeping with head toward South or East is preferred.'),
    roomId: 'master',
  },
  {
    id: 'pooja',
    icon: 'lamps-outline',
    title: pair('பூஜை அறை / சாமி மாடம்', 'Pooja room / shrine'),
    check: pair('வடகிழக்கு (ஈசான்யம்), வடக்கு அல்லது கிழக்குப் பகுதியில் உள்ளதா?', 'Is it in the Northeast (Ishanya), North, or East?'),
    tip: pair('கழிவறைச் சுவரை ஒட்டியோ படிக்கட்டுக்குக் கீழேயோ இல்லாமல் அமைதியான இடத்தில் இருக்க வேண்டும்.', 'Keep it away from toilet walls and never directly underneath a staircase.'),
    roomId: 'pooja',
  },
  {
    id: 'water',
    icon: 'water-well-outline',
    title: pair('நிலத்தடி நீர் / போர்வெல் / சம்ப்', 'Borewell / water sump'),
    check: pair('வடகிழக்கு, வடக்கு அல்லது கிழக்குப் பகுதியில் உள்ளதா?', 'Is underground water placed in the NE, North, or East?'),
    tip: pair('தென்மேற்கு மற்றும் தென்கிழக்கு மூலைகளில் நிலத்தடி நீர்த்தொட்டி இல்லாமல் இருப்பது சிறப்பு.', 'Keep underground water tanks out of the SW and SE corners.'),
    roomId: 'underTank',
  },
  {
    id: 'waste',
    icon: 'water-off-outline',
    title: pair('கழிவறை / செப்டிக் டேங்க்', 'Toilet / septic tank'),
    check: pair('வடமேற்கு அல்லது மேற்குப் பகுதியில் அமைந்துள்ளதா?', 'Are they positioned in the Northwest or West?'),
    tip: pair('வடகிழக்கு (ஈசான்யம்), தென்மேற்கு மற்றும் வீட்டின் மையத்தில் (பிரம்மஸ்தானம்) கட்டாயம் தவிர்க்கவும்.', 'Strictly avoid NE, SW, and the center (Brahmasthana) of the home.'),
    roomId: 'septicTank',
  },
];

export function checklistForFacing(facing: FacingDirection): ChecklistItem[] {
  return [ENTRANCE_CHECK[facing], ...COMMON_CHECKS];
}

export function checklistGrade(checked: number, total: number): 'great' | 'good' | 'review' {
  if (total === 0) return 'review';
  const ratio = checked / total;
  if (ratio >= 0.8) return 'great';
  if (ratio >= 0.5) return 'good';
  return 'review';
}
