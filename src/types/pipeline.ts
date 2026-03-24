export type PipelineStep = {
  id?: string;
  name?: string;
  type?: string;
  stepName?: string;
  capsule?: string;
  params?: Record<string, any>;
};

export type TriggerSpec = {
  eventName?: string;
  type?: string;
  cronExpression?: string;
};

export type PipelineJson = {
  name?: string;
  description?: string;
  triggerSpec?: TriggerSpec;
  flowSpec: {
    [trackName: string]: PipelineStep[];
  };
};

export type DeploymentJson = {
  pipelineName: string;
  activeConfiguration?: {
    name?: string;
    minReplicaCount?: number;
    replicaCount?: number;
    environment?: {
      name?: string;
    };
  };
};

export type PipelineCapability =
  | 'api'
  | 'scheduler'
  | 'eventPublisher'
  | 'eventConsumer'
  | 'dbConnector'
  | 'storageConnector'
  | 'capsule';

export type PipelineDeploymentView = {
  environmentName?: string;
  name?: string;
  minReplica?: number;
  maxReplica?: number;
};

export type PipelineNodeData = {
  pipeline: string;
  description?: string;
  triggerType?: string;
  triggerEvent?: string;
  capabilities: PipelineCapability[];
  publishedEvents: string[];
  deployments?: PipelineDeploymentView[];
};