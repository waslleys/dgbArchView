import { MarkerType } from 'reactflow';
import type { Edge, Node } from 'reactflow';
import type { PipelineNodeData } from '../types/pipeline';

const MIN_STATIC_LENGTH = 4;

/**
 * Returns true if the string contains {{ ... }} placeholders.
 * Uses [\s\S]*? (non-greedy, any char) to tolerate any content inside.
 */
function hasTemplate(value: string): boolean {
  return /\{\{[\s\S]*?\}\}/.test(value);
}

/**
 * Extracts the static literal strings from a template.
 *
 * Step 1 — parts outside {{ }}:
 *   "prefix-{{ var }}"  →  ["prefix-"]
 *
 * Step 2 (fallback) — quoted strings inside {{ }}:
 *   '{{ CONCAT("prefix-", var) }}'  →  ["prefix-"]
 */
function extractStaticLiterals(template: string): string[] {
  // Step 1: static content outside {{ ... }}
  const outsideParts = template.split(/\{\{[\s\S]*?\}\}/);
  const outsideLiterals = outsideParts
    .map((p) => p.trim())
    .filter((p) => p.length >= MIN_STATIC_LENGTH);

  if (outsideLiterals.length > 0) return outsideLiterals;

  // Step 2: quoted string literals anywhere in the template
  const quotedLiterals: string[] = [];
  for (const m of template.matchAll(/["']([^"']{1,})["']/g)) {
    const lit = m[1].trim();
    if (lit.length >= MIN_STATIC_LENGTH) quotedLiterals.push(lit);
  }

  return quotedLiterals;
}

/**
 * Returns true if all static literals extracted from the template
 * appear somewhere in the candidate string.
 */
function matchesTemplate(template: string, candidate: string): boolean {
  if (!hasTemplate(template)) return false;
  const literals = extractStaticLiterals(template);
  if (literals.length === 0) return false;
  return literals.every((lit) => candidate.includes(lit));
}

const SUGGESTED_COLOR = '#e67e22';

function makeSuggestedEdge(sourceId: string, targetId: string, matchedEvent: string): Edge {
  return {
    id: `suggested-${sourceId}-${targetId}-${matchedEvent}`,
    source: sourceId,
    target: targetId,
    type: 'custom',
    animated: false,
    deletable: false,
    data: { tooltip: `~${matchedEvent}` },
    markerEnd: { type: MarkerType.ArrowClosed, color: SUGGESTED_COLOR, width: 14, height: 14 },
    style: { stroke: SUGGESTED_COLOR, strokeWidth: 1.5 },
  };
}

/**
 * Builds suggested edges between pipelines when either side uses {{ }} templates.
 *
 * Case A: target triggerEvent has template → match source publishedEvents.
 * Case B: source publishedEvent has template → match target triggerEvent.
 *
 * Skips pairs that already have an exact auto-detected or manual edge.
 */
export function buildSuggestedRelations(
  pipelineNodes: Node<PipelineNodeData>[],
  existingEdges: Edge[]
): Edge[] {
  const existingPairs = new Set(existingEdges.map((e) => `${e.source}→${e.target}`));
  const suggestedPairs = new Set<string>();
  const suggestedEdges: Edge[] = [];

  function tryAdd(sourceId: string, targetId: string, matchedEvent: string) {
    const pair = `${sourceId}→${targetId}`;
    if (existingPairs.has(pair) || suggestedPairs.has(pair)) return;
    suggestedPairs.add(pair);
    suggestedEdges.push(makeSuggestedEdge(sourceId, targetId, matchedEvent));
  }

  // Case A: target triggerEvent has template → match source publishedEvents
  for (const targetNode of pipelineNodes) {
    const triggerEvent = String(targetNode.data?.triggerEvent ?? '').trim();
    if (!hasTemplate(triggerEvent)) continue;

    for (const sourceNode of pipelineNodes) {
      if (sourceNode.id === targetNode.id) continue;
      for (const eventName of sourceNode.data?.publishedEvents ?? []) {
        if (!matchesTemplate(triggerEvent, eventName.trim())) continue;
        tryAdd(sourceNode.id, targetNode.id, eventName.trim());
        break;
      }
    }
  }

  // Case B: source publishedEvent has template → match target triggerEvent
  for (const sourceNode of pipelineNodes) {
    const templateEvents = (sourceNode.data?.publishedEvents ?? []).filter(hasTemplate);
    if (templateEvents.length === 0) continue;

    for (const targetNode of pipelineNodes) {
      if (sourceNode.id === targetNode.id) continue;
      const triggerEvent = String(targetNode.data?.triggerEvent ?? '').trim();
      if (!triggerEvent || hasTemplate(triggerEvent)) continue;

      for (const tmpl of templateEvents) {
        if (!matchesTemplate(tmpl, triggerEvent)) continue;
        tryAdd(sourceNode.id, targetNode.id, triggerEvent);
        break;
      }
    }
  }

  return suggestedEdges;
}
