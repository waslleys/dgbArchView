import type {
  DeploymentJson,
  PipelineCapability,
  PipelineJson,
} from './pipeline';

export type ManualEdgeSnapshot = {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
};

export type WorkspaceSnapshot = {
  version: 1;
  pipelines: PipelineJson[];
  deployments: Record<string, DeploymentJson[]>;
  nodePositions: Record<string, { x: number; y: number }>;
  filters: {
    searchText: string;
    selectedCapability: PipelineCapability | 'all';
    selectedEnvironment: string;
  };
  selectedNodeId: string | null;
  manualEdges: ManualEdgeSnapshot[];
  exportedAt: string;
};