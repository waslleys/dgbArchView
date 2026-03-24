import type { Node } from 'reactflow';
import type { PipelineJson, PipelineNodeData } from '../types/pipeline';
import { detectCapabilities, detectPublishedEvents } from './detectCapabilities';

export function buildPipelineCardNode(
  pipeline: PipelineJson,
  position: { x: number; y: number }
): Node<PipelineNodeData> {
  const pipelineId = pipeline.name || 'pipeline-sem-nome';

  const data: PipelineNodeData = {
    pipeline: pipelineId,
    description: pipeline.description,
    triggerType: pipeline.triggerSpec?.type,
    triggerEvent:
      pipeline.triggerSpec?.eventName || pipeline.triggerSpec?.cronExpression,
    capabilities: detectCapabilities(pipeline),
    publishedEvents: detectPublishedEvents(pipeline),
  };

  return {
    id: `${pipelineId}:root`,
    position,
    type: 'pipeline',
    data,
  };
}

export function buildPipelineCardGraph(
  pipelines: PipelineJson[]
): { nodes: Node<PipelineNodeData>[]; edges: [] } {
  const columns = 4;
  const horizontalGap = 340;
  const verticalGap = 240;

  const nodes = pipelines.map((pipeline, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);

    return buildPipelineCardNode(pipeline, {
      x: col * horizontalGap,
      y: row * verticalGap,
    });
  });

  return {
    nodes,
    edges: [],
  };
}