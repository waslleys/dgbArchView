import { MarkerType } from 'reactflow';
import type { Edge, Node } from 'reactflow';
import type { PipelineNodeData } from '../types/pipeline';

const AUTO_EDGE_COLOR = '#1a1a1a';

export function buildPipelineRelations(
  pipelineNodes: Node<PipelineNodeData>[]
): Edge[] {
  const edgesMap = new Map<string, Edge>();

  for (const sourceNode of pipelineNodes) {
    const publishedEvents = sourceNode.data?.publishedEvents ?? [];

    for (const eventName of publishedEvents) {
      for (const targetNode of pipelineNodes) {
        if (sourceNode.id === targetNode.id) continue;

        const triggerEvent = targetNode.data?.triggerEvent
          ? String(targetNode.data.triggerEvent)
          : '';

        if (!triggerEvent || triggerEvent !== eventName) continue;

        const key = `${sourceNode.id}-${targetNode.id}-${eventName}`;

        if (!edgesMap.has(key)) {
          edgesMap.set(key, {
            id: `edge-${key}`,
            source: sourceNode.id,
            target: targetNode.id,
            type: 'custom',
            animated: false,
            data: { tooltip: eventName },
            markerEnd: { type: MarkerType.ArrowClosed, color: AUTO_EDGE_COLOR, width: 14, height: 14 },
            style: { stroke: AUTO_EDGE_COLOR, strokeWidth: 2 },
          });
        }
      }
    }
  }

  return Array.from(edgesMap.values());
}
