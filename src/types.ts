export type Network = 'tram' | 'trolley' | 'both';
export type NodeKind = 'substation' | 'rdz' | 'si' | 'junction';
export type SwitchState = 'on' | 'off';

export interface BaseNodeData {
  kind: NodeKind;
  label: string;
  network: Network;
  notes?: string;
  address?: string;
  feeders?: string[];
  [key: string]: unknown;
}

export interface SubstationData extends BaseNodeData {
  kind: 'substation';
  hasTram: boolean;
  hasTrolley: boolean;
  feederCount: number;
}

export interface RDZData extends BaseNodeData {
  kind: 'rdz';
  state: SwitchState;
}

export interface SIData extends BaseNodeData {
  kind: 'si';
  state: SwitchState;
}

export interface JunctionData extends BaseNodeData {
  kind: 'junction';
}

export type AppNodeData = SubstationData | RDZData | SIData | JunctionData;

export interface EdgeData {
  network: Network;
  [key: string]: unknown;
}