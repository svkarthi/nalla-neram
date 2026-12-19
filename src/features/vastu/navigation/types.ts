import type { FacingDirection } from '../data/entrances';
import type { RoomId } from '../data/rooms';

export type VastuStackParamList = {
  VastuTabs: undefined;
  Manaiyadi: { roomId?: RoomId } | undefined;
  VastuDays: undefined;
  EntranceFinder: { facing?: FacingDirection } | undefined;
  PlotGuide: undefined;
  HomeChecklist: { facing?: FacingDirection } | undefined;
  RoomDetail: { roomId: RoomId };
};

export type VastuTabParamList = {
  Compass: undefined;
  Guide: undefined;
  Plan: undefined;
  Report: undefined;
};
