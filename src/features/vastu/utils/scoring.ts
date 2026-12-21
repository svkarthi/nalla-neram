import { ROOM_BY_ID, ROOMS, type Room, type RoomId } from '../data/rooms';
import type { ZoneId } from '../data/zones';

export type Placements = Partial<Record<RoomId, ZoneId>>;
export type Verdict = 'ideal' | 'acceptable' | 'neutral' | 'avoid';
export type Coverage = 'empty' | 'single' | 'partial' | 'complete';

export const VERDICT_SCORE: Record<Verdict, number> = {
  ideal: 100,
  acceptable: 60,
  neutral: 30,
  avoid: 0,
};

/** F6: Key rooms derived directly from existing room weights (`weight === 2`). */
export const KEY_ROOM_IDS: RoomId[] = ROOMS.filter((r) => r.weight === 2).map((r) => r.id);

export function verdictFor(room: Room, zone: ZoneId): Verdict {
  if (room.ideal.includes(zone)) return 'ideal';
  if (room.avoid.includes(zone)) return 'avoid';
  if (room.acceptable.includes(zone)) return 'acceptable';
  return 'neutral';
}

export type Finding = {
  roomId: RoomId;
  zone: ZoneId;
  verdict: Verdict;
  score: number;
};

export type Analysis = {
  /** Weighted score 0-100, or `null` when nothing is placed yet. */
  score: number | null;
  findings: Finding[];
  unplaced: RoomId[];
  /** F6: Coverage metadata so single-room or partial plans never pose as complete property scores. */
  coverage: Coverage;
  assessedCount: number;
  totalRooms: number;
  keyRoomsAssessed: number;
  keyRoomsTotal: number;
  keyRoomsMissing: RoomId[];
  isProvisional: boolean;
};

export function analyse(placements: Placements): Analysis {
  const findings: Finding[] = [];
  const unplaced: RoomId[] = [];
  let weighted = 0;
  let totalWeight = 0;

  for (const room of ROOMS) {
    const zone = placements[room.id];
    if (!zone) {
      unplaced.push(room.id);
      continue;
    }
    const verdict = verdictFor(ROOM_BY_ID[room.id], zone);
    const score = VERDICT_SCORE[verdict];
    findings.push({ roomId: room.id, zone, verdict, score });
    weighted += score * room.weight;
    totalWeight += room.weight;
  }

  const keyRoomsMissing = KEY_ROOM_IDS.filter((id) => !placements[id]);
  const keyRoomsAssessed = KEY_ROOM_IDS.length - keyRoomsMissing.length;
  const assessedCount = findings.length;
  const coverage: Coverage =
    assessedCount === 0
      ? 'empty'
      : assessedCount === 1
        ? 'single'
        : keyRoomsMissing.length > 0
          ? 'partial'
          : 'complete';

  return {
    score: totalWeight === 0 ? null : Math.round(weighted / totalWeight),
    findings,
    unplaced,
    coverage,
    assessedCount,
    totalRooms: ROOMS.length,
    keyRoomsAssessed,
    keyRoomsTotal: KEY_ROOM_IDS.length,
    keyRoomsMissing,
    isProvisional: coverage === 'single' || coverage === 'partial',
  };
}

export type Grade = 'excellent' | 'good' | 'fair' | 'poor';

export function gradeFor(score: number): Grade {
  if (score >= 85) return 'excellent';
  if (score >= 65) return 'good';
  if (score >= 40) return 'fair';
  return 'poor';
}
