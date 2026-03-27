import dagre from 'dagre';
import type { Edge, Node } from 'reactflow';

const NODE_WIDTH = 200;
const NODE_HEIGHT = 100;
const GROUP_PADDING = 50;
const GROUP_HEADER_HEIGHT = 36;
const GROUP_GAP = 100;

export function applyDagreLayout<T>(
  nodes: Node<T>[],
  edges: Edge[],
  direction: 'LR' | 'TB' = 'LR'
): Node<T>[] {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({ rankdir: direction, nodesep: 60, ranksep: 140, edgesep: 40 });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });

  edges.forEach((edge) => {
    if (dagreGraph.hasNode(edge.source) && dagreGraph.hasNode(edge.target)) {
      dagreGraph.setEdge(edge.source, edge.target);
    }
  });

  dagre.layout(dagreGraph);

  return nodes.map((node) => {
    const pos = dagreGraph.node(node.id);
    return {
      ...node,
      position: {
        x: pos.x - NODE_WIDTH / 2,
        y: pos.y - NODE_HEIGHT / 2,
      },
    };
  });
}

/**
 * Layout for grouped pipelines: runs dagre within each group, then arranges groups side by side.
 * Returns updated nodes and a map of group sizes { [groupId]: { width, height } }.
 */
export function applyGroupedDagreLayout(
  nodes: Node[],
  edges: Edge[],
  direction: 'LR' | 'TB' = 'LR'
): { nodes: Node[]; groupSizes: Record<string, { width: number; height: number }> } {
  const groupNodes = nodes.filter((n) => n.type === 'group');
  const pipelineNodes = nodes.filter((n) => n.type !== 'group');

  if (groupNodes.length === 0) {
    return {
      nodes: applyDagreLayout(pipelineNodes, edges, direction),
      groupSizes: {},
    };
  }

  // Group pipeline nodes by their parentNode
  const childrenByGroup = new Map<string, Node[]>();
  const orphans: Node[] = [];

  pipelineNodes.forEach((n) => {
    const parentId = (n as any).parentNode as string | undefined;
    if (parentId) {
      const arr = childrenByGroup.get(parentId) ?? [];
      arr.push(n);
      childrenByGroup.set(parentId, arr);
    } else {
      orphans.push(n);
    }
  });

  let currentX = 0;
  const resultNodes: Node[] = [];
  const groupSizes: Record<string, { width: number; height: number }> = {};

  groupNodes.forEach((group) => {
    const children = childrenByGroup.get(group.id) ?? [];
    if (children.length === 0) return;

    const childIds = new Set(children.map((c) => c.id));
    const internalEdges = edges.filter(
      (e) => childIds.has(e.source) && childIds.has(e.target)
    );

    // Layout children internally
    const laidChildren = applyDagreLayout(children, internalEdges, direction);

    // Compute bounding box
    const minX = Math.min(...laidChildren.map((n) => n.position.x));
    const minY = Math.min(...laidChildren.map((n) => n.position.y));
    const maxX = Math.max(...laidChildren.map((n) => n.position.x + NODE_WIDTH));
    const maxY = Math.max(...laidChildren.map((n) => n.position.y + NODE_HEIGHT));

    const groupW = maxX - minX + GROUP_PADDING * 2;
    const groupH = maxY - minY + GROUP_PADDING * 2 + GROUP_HEADER_HEIGHT;

    groupSizes[group.id] = { width: groupW, height: groupH };

    resultNodes.push({
      ...group,
      position: { x: currentX, y: 0 },
      style: { ...(group.style ?? {}), width: groupW, height: groupH },
    });

    laidChildren.forEach((child) => {
      resultNodes.push({
        ...child,
        position: {
          x: child.position.x - minX + GROUP_PADDING,
          y: child.position.y - minY + GROUP_PADDING + GROUP_HEADER_HEIGHT,
        },
      });
    });

    currentX += groupW + GROUP_GAP;
  });

  // Append orphan nodes (ungrouped) to the right
  if (orphans.length > 0) {
    const orphanEdges = edges.filter(
      (e) =>
        orphans.some((n) => n.id === e.source) &&
        orphans.some((n) => n.id === e.target)
    );
    const laidOrphans = applyDagreLayout(orphans, orphanEdges, direction);
    const minOX = Math.min(...laidOrphans.map((n) => n.position.x));
    laidOrphans.forEach((n) => {
      resultNodes.push({
        ...n,
        position: { x: n.position.x - minOX + currentX, y: n.position.y },
      });
    });
  }

  return { nodes: resultNodes, groupSizes };
}
