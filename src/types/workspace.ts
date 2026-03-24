import type {
  DeploymentJson,
  PipelineCapability,
  PipelineJson,
} from './pipeline';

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
  exportedAt: string;
};