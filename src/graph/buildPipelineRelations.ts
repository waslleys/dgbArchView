import type { Edge, Node } from 'reactflow';
import type { PipelineNodeData } from '../types/pipeline';

export function buildPipelineRelations(
  pipelineNodes: Node<PipelineNodeData>[]
): Edge[] {
  const edgesMap = new Map<string, Edge>();

  for (const sourceNode of pipelineNodes) {
    const sourceData = sourceNode.data;
    const publishedEvents = sourceData?.publishedEvents ?? [];

    for (const eventName of publishedEvents) {
      for (const targetNode of pipelineNodes) {
        if (sourceNode.id === targetNode.id) continue;

        const targetData = targetNode.data;
        const triggerEvent = targetData?.triggerEvent
          ? String(targetData.triggerEvent)
          : '';

        if (!triggerEvent || triggerEvent !== eventName) continue;

        const key = `${sourceNode.id}-${targetNode.id}-${eventName}`;

        if (!edgesMap.has(key)) {
          edgesMap.set(key, {
            id: `edge-${key}`,
            source: sourceNode.id,
            target: targetNode.id,
            label: eventName,
            type: 'smoothstep',
            animated: true,
          });
        }
      }
    }
  }

  return Array.from(edgesMap.values());
}