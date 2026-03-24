import type { PipelineStep } from '../types/pipeline';

type FlowSpec = Record<string, PipelineStep[]>;

export function getOrderedTrackEntries(flowSpec?: FlowSpec): Array<[string, PipelineStep[]]> {
  const entries = Object.entries(flowSpec ?? {});
  if (entries.length === 0) return [];

  const trackMap = new Map<string, PipelineStep[]>(entries);
  const visited = new Set<string>();
  const ordered: Array<[string, PipelineStep[]]> = [];

  const addTrack = (trackName: string) => {
    if (visited.has(trackName)) return;
    const steps = trackMap.get(trackName);
    if (!steps) return;

    visited.add(trackName);
    ordered.push([trackName, steps]);

    for (const step of steps) {
      const stepId = step.id?.trim();
      if (!stepId) continue;

      const processTrack = `${stepId}-onProcessTrack`;
      const exceptionTrack = `${stepId}-onExceptionTrack`;

      if (trackMap.has(processTrack)) {
        addTrack(processTrack);
      }

      if (trackMap.has(exceptionTrack)) {
        addTrack(exceptionTrack);
      }
    }
  };

  if (trackMap.has('start')) {
    addTrack('start');
  }

  for (const [trackName] of entries) {
    if (trackName === 'start') continue;
    addTrack(trackName);
  }

  return ordered;
}