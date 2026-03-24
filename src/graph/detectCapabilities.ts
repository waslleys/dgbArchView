import type {
  PipelineCapability,
  PipelineJson,
  PipelineStep,
} from '../types/pipeline';

function normalizeTriggerType(triggerType?: string): PipelineCapability | null {
  if (!triggerType) return null;

  const normalized = String(triggerType).toLowerCase();

  if (normalized.includes('cron') || normalized.includes('schedule')) {
    return 'scheduler';
  }

  if (normalized.includes('event')) {
    return 'eventConsumer';
  }

  if (normalized.includes('api') || normalized.includes('rest')) {
    return 'api';
  }

  return 'api';
}

function detectStepCapabilities(step: PipelineStep): PipelineCapability[] {
  const capabilities: PipelineCapability[] = [];

  if (step?.type === 'capsule') {
    capabilities.push('capsule');
  }

  if (step?.type === 'connector' && step?.name === 'event-publisher-connector') {
    capabilities.push('eventPublisher');
  }

  if (step?.type === 'connector' && step?.name === 'db-connector-v2') {
    capabilities.push('dbConnector');
  }

  if (
    step?.type === 'connector' &&
    step?.name === 'digibee-storage-connector'
  ) {
    capabilities.push('storageConnector');
  }

  return capabilities;
}

export function detectCapabilities(pipeline: PipelineJson): PipelineCapability[] {
  const capabilities = new Set<PipelineCapability>();

  const triggerCapability = normalizeTriggerType(pipeline.triggerSpec?.type);
  if (triggerCapability) {
    capabilities.add(triggerCapability);
  }

  Object.values(pipeline.flowSpec || {}).forEach((steps) => {
    (steps || []).forEach((step) => {
      detectStepCapabilities(step).forEach((capability) =>
        capabilities.add(capability)
      );
    });
  });

  return Array.from(capabilities);
}

export function detectPublishedEvents(pipeline: PipelineJson): string[] {
  const publishedEvents = new Set<string>();

  Object.values(pipeline.flowSpec || {}).forEach((steps) => {
    (steps || []).forEach((step) => {
      if (
        step?.type === 'connector' &&
        step?.name === 'event-publisher-connector' &&
        step?.params?.eventName
      ) {
        publishedEvents.add(String(step.params.eventName));
      }
    });
  });

  return Array.from(publishedEvents);
}