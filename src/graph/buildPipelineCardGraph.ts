import type { Node } from 'reactflow';
import type { GroupNodeData, PipelineJson, PipelineNodeData } from '../types/pipeline';
import { detectCapabilities, detectPublishedEvents } from './detectCapabilities';

const CHILD_SPACING_X = 220;  // 180px node + 40px gap
const CHILD_SPACING_Y = 110;  // ~70px node + 40px gap
const MAX_COLS = 3;
const GROUP_PADDING = 50;
const GROUP_HEADER_HEIGHT = 36;
const GROUP_GAP = 80;

function sanitizeId(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function buildPipelineCardNode(
  pipeline: PipelineJson,
  position: { x: number; y: number },
  parentId?: string
): Node<PipelineNodeData> {
  const pipelineId = pipeline.name || 'pipeline-sem-nome';

  const data: PipelineNodeData = {
    pipeline: pipelineId,
    projectName: pipeline.projectName,
    description: pipeline.description,
    triggerType: pipeline.triggerSpec?.type,
    triggerEvent:
      pipeline.triggerSpec?.eventName || pipeline.triggerSpec?.cronExpression,
    capabilities: detectCapabilities(pipeline),
    publishedEvents: detectPublishedEvents(pipeline),
  };

  const node: Node<PipelineNodeData> = {
    id: `${pipelineId}:root`,
    position,
    type: 'pipeline',
    data,
  };

  if (parentId) {
    node.parentNode = parentId;
    node.extent = 'parent';
  }

  return node;
}

function computeGroupSize(count: number): { width: number; height: number } {
  const cols = Math.min(count, MAX_COLS);
  const rows = Math.ceil(count / MAX_COLS);
  const width = GROUP_PADDING + (cols - 1) * CHILD_SPACING_X + 180 + GROUP_PADDING;
  const height = GROUP_PADDING + GROUP_HEADER_HEIGHT + (rows - 1) * CHILD_SPACING_Y + 70 + GROUP_PADDING;
  return { width, height };
}

export function buildPipelineCardGraph(
  pipelines: PipelineJson[]
): { groupNodes: Node<GroupNodeData>[]; pipelineNodes: Node<PipelineNodeData>[] } {
  // Separate pipelines by project name
  const byProject = new Map<string, PipelineJson[]>();
  const ungrouped: PipelineJson[] = [];

  for (const pipeline of pipelines) {
    const project = pipeline.projectName?.trim();
    if (project) {
      const arr = byProject.get(project) ?? [];
      arr.push(pipeline);
      byProject.set(project, arr);
    } else {
      ungrouped.push(pipeline);
    }
  }

  const groupNodes: Node<GroupNodeData>[] = [];
  const pipelineNodes: Node<PipelineNodeData>[] = [];

  let currentGroupX = 0;

  // Build grouped pipelines
  for (const [projectName, projectPipelines] of byProject) {
    const groupId = `group-${sanitizeId(projectName)}`;
    const { width: groupW, height: groupH } = computeGroupSize(projectPipelines.length);

    groupNodes.push({
      id: groupId,
      type: 'group',
      position: { x: currentGroupX, y: 0 },
      style: { width: groupW, height: groupH },
      data: { label: projectName },
    });

    projectPipelines.forEach((pipeline, index) => {
      const col = index % MAX_COLS;
      const row = Math.floor(index / MAX_COLS);
      const childX = GROUP_PADDING + col * CHILD_SPACING_X;
      const childY = GROUP_PADDING + GROUP_HEADER_HEIGHT + row * CHILD_SPACING_Y;
      pipelineNodes.push(buildPipelineCardNode(pipeline, { x: childX, y: childY }, groupId));
    });

    currentGroupX += groupW + GROUP_GAP;
  }

  // Build ungrouped pipelines (simple grid, placed after groups)
  ungrouped.forEach((pipeline, index) => {
    const col = index % 4;
    const row = Math.floor(index / 4);
    pipelineNodes.push(
      buildPipelineCardNode(pipeline, { x: currentGroupX + col * 340, y: row * 240 })
    );
  });

  return { groupNodes, pipelineNodes };
}
