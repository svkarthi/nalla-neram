import type { RoomId } from '../data/rooms';

export type VastuStackParamList = {
  VastuTabs: undefined;
  Manaiyadi: { roomId?: RoomId } | undefined;
  VastuDays: undefined;
  RoomDetail: { roomId: RoomId };
};

export type VastuTabParamList = {
  Compass: undefined;
  Guide: undefined;
  Plan: undefined;
  Report: undefined;
};
