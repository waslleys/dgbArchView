import type { DeploymentJson, PipelineJson } from '../types/pipeline';

export type ParsedUploadResult =
  | {
      kind: 'pipeline';
      data: PipelineJson;
    }
  | {
      kind: 'deployment';
      data: DeploymentJson;
    };

function normalizePipeline(raw: any): PipelineJson {
  return {
    name: raw?.name,
    description: raw?.description,
    projectName: raw?.projectName,
    triggerSpec: raw?.triggerSpec,
    flowSpec: raw?.flowSpec ?? {},
  };
}

function normalizeDeployment(raw: any): DeploymentJson {
  return {
    pipelineName: raw?.pipeline?.name,
    activeConfiguration: raw?.activeConfiguration,
  };
}

export function parseUploadedFileContent(content: string): ParsedUploadResult {
  const raw = JSON.parse(content);

  if (raw && raw.flowSpec) {
    return {
      kind: 'pipeline',
      data: normalizePipeline(raw),
    };
  }

  if (raw && raw.pipeline?.name) {
    return {
      kind: 'deployment',
      data: normalizeDeployment(raw),
    };
  }

  throw new Error('Arquivo não parece ser um pipeline ou deployment válido.');
}
