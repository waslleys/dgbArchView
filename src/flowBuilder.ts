import type { Node } from 'reactflow';

export type PipelineJson = {
  name?: string;
  description?: string;
  triggerSpec?: {
    eventName?: string;
    type?: string;
    cronExpression?: string;
  };
  flowSpec: {
    [trackName: string]: any[];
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
  | 'dbConnector'
  | 'storageConnector'
  | 'capsule';

function normalizeTriggerType(triggerType?: string): PipelineCapability | null {
  if (!triggerType) return null;

  const normalized = String(triggerType).toLowerCase();

  if (normalized.includes('cron') || normalized.includes('schedule')) {
    return 'scheduler';
  }

  if (normalized.includes('api') || normalized.includes('rest')) {
    return 'api';
  }

  return 'api';
}

export function buildFlowFromJson(
  json: PipelineJson,
  offsetX = 0,
  offsetY = 0
): { nodes: Node[]; edges: [] } {
  const nodes: Node[] = [];
  const flowSpec = json.flowSpec || {};

  const pipelineId = json.name || 'pipeline-sem-nome';
  const pipelineDescription = json.description;
  const triggerType = json.triggerSpec?.type;
  const triggerEvent =
    json.triggerSpec?.eventName || json.triggerSpec?.cronExpression;

  const capabilities = new Set<PipelineCapability>();
  const publishedEvents = new Set<string>();

  const triggerCapability = normalizeTriggerType(triggerType);
  if (triggerCapability) {
    capabilities.add(triggerCapability);
  }

  Object.values(flowSpec).forEach((steps) => {
    (steps || []).forEach((step: any) => {
      if (step?.type === 'capsule') {
        capabilities.add('capsule');
      }

      if (step?.type === 'connector' && step?.name === 'event-publisher-connector') {
        capabilities.add('eventPublisher');
        if (step?.params?.eventName) {
          publishedEvents.add(String(step.params.eventName));
        }
      }

      if (step?.type === 'connector' && step?.name === 'db-connector-v2') {
        capabilities.add('dbConnector');
      }

      if (
        step?.type === 'connector' &&
        step?.name === 'digibee-storage-connector'
      ) {
        capabilities.add('storageConnector');
      }
    });
  });

  const pipelineNodeId = `${pipelineId}:root`;

  nodes.push({
    id: pipelineNodeId,
    position: { x: offsetX, y: offsetY },
    type: 'pipeline',
    data: {
      pipeline: pipelineId,
      description: pipelineDescription,
      triggerEvent,
      triggerType,
      capabilities: Array.from(capabilities),
      publishedEvents: Array.from(publishedEvents),
    },
  });

  return { nodes, edges: [] };
}