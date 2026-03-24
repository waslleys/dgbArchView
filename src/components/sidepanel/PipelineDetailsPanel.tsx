import React, { useMemo, useState } from 'react';
import type {
  PipelineJson,
  PipelineNodeData,
  PipelineStep,
} from '../../types/pipeline';
import { CapabilityIcon } from '../nodes/CapabilityIcon';
import { PipelineInternalFlowView } from './PipelineInternalFlowView';
import type { Node } from 'reactflow';
import { getOrderedTrackEntries } from '../../utils/pipelineTracks';

type Props = {
  node: Node<PipelineNodeData> | null;
  pipelineJson: PipelineJson | null;
  onClose: () => void;
};

function getStepTitle(step: PipelineStep): string {
  if (step.type === 'capsule') {
    return step.capsule || step.stepName || step.id || 'Capsule';
  }

  return step.stepName || step.name || step.id || 'Step';
}

function getStepSubtitle(step: PipelineStep): string {
  if (step.type === 'capsule') {
    return 'capsule';
  }

  if (step.type === 'connector') {
    return step.name || 'connector';
  }

  return step.type || 'step';
}

function getRelevantParams(
  step: PipelineStep
): Array<{ label: string; value: string }> {
  const params = step.params || {};
  const items: Array<{ label: string; value: string }> = [];

  const candidates: Array<[string, unknown]> = [
    ['eventName', params.eventName],
    ['url', params.url],
    ['operation', params.operation],
    ['remoteDirectory', params.remoteDirectory],
    ['method', params.method],
    ['bucket', params.bucket],
    ['fileName', params.fileName],
    ['queue', params.queue],
    ['topic', params.topic],
  ];

  candidates.forEach(([label, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      items.push({ label, value: String(value) });
    }
  });

  return items;
}

export const PipelineDetailsPanel: React.FC<Props> = ({
  node,
  pipelineJson,
  onClose,
}) => {
  const [internalViewMode, setInternalViewMode] = useState<'diagram' | 'list'>(
    'diagram'
  );

  const internalStats = useMemo(() => {
    const trackEntries = getOrderedTrackEntries(pipelineJson?.flowSpec);
    const totalSteps = trackEntries.reduce(
      (acc, [, steps]) => acc + (steps?.length ?? 0),
      0
    );

    return {
      trackEntries,
      totalSteps,
    };
  }, [pipelineJson]);

  if (!node) {
    return (
      <aside
        style={{
          borderLeft: '1px solid #ddd',
          background: '#fff',
          padding: 16,
          overflow: 'auto',
        }}
      >
        <div style={{ fontSize: 16, fontWeight: 700, color: '#222' }}>
          Detalhes do pipeline
        </div>

        <div
          style={{
            marginTop: 14,
            fontSize: 13,
            color: '#666',
            lineHeight: 1.5,
          }}
        >
          Clique em um pipeline no canvas para ver os detalhes.
        </div>
      </aside>
    );
  }

  const data = node.data;
  const deployments = data.deployments ?? [];
  const capabilities = data.capabilities ?? [];
  const publishedEvents = data.publishedEvents ?? [];
  const { trackEntries, totalSteps } = internalStats;

  return (
    <aside
      style={{
        borderLeft: '1px solid #ddd',
        background: '#fff',
        padding: 16,
        overflow: 'auto',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: '#222',
              lineHeight: 1.2,
              wordBreak: 'break-word',
            }}
          >
            {data.pipeline}
          </div>

          {(data.triggerType || data.triggerEvent) && (
            <div
              style={{
                marginTop: 6,
                fontSize: 12,
                color: '#555',
                lineHeight: 1.4,
              }}
            >
              {[data.triggerType, data.triggerEvent].filter(Boolean).join(' • ')}
            </div>
          )}
        </div>

        <button
          onClick={onClose}
          style={{
            border: '1px solid #ccc',
            background: '#fff',
            borderRadius: 8,
            padding: '6px 10px',
            cursor: 'pointer',
            fontSize: 12,
          }}
        >
          Fechar
        </button>
      </div>

      {data.description && (
        <section style={{ marginTop: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#444' }}>
            Descrição
          </div>
          <div
            style={{
              marginTop: 6,
              fontSize: 13,
              color: '#333',
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap',
            }}
          >
            {data.description}
          </div>
        </section>
      )}

      <section style={{ marginTop: 18 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#444' }}>
          Capabilities
        </div>

        {capabilities.length === 0 ? (
          <div style={{ marginTop: 6, fontSize: 13, color: '#666' }}>
            Nenhuma capability detectada.
          </div>
        ) : (
          <div
            style={{
              marginTop: 8,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            {capabilities.map((capability) => (
              <div
                key={capability}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  border: '1px solid #ececec',
                  borderRadius: 10,
                  padding: '6px 8px',
                  background: '#fafafa',
                }}
              >
                <CapabilityIcon capability={capability} />
                <span style={{ fontSize: 12, color: '#333' }}>{capability}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section style={{ marginTop: 18 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#444' }}>
          Eventos publicados
        </div>

        {publishedEvents.length === 0 ? (
          <div style={{ marginTop: 6, fontSize: 13, color: '#666' }}>
            Nenhum evento publicado detectado.
          </div>
        ) : (
          <div style={{ marginTop: 8, display: 'grid', gap: 8 }}>
            {publishedEvents.map((eventName) => (
              <div
                key={eventName}
                style={{
                  border: '1px solid #ececec',
                  borderRadius: 10,
                  padding: '8px 10px',
                  background: '#fafafa',
                  fontSize: 12,
                  color: '#333',
                  wordBreak: 'break-word',
                }}
              >
                {eventName}
              </div>
            ))}
          </div>
        )}
      </section>

      <section style={{ marginTop: 18 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#444' }}>
          Deployments
        </div>

        {deployments.length === 0 ? (
          <div style={{ marginTop: 6, fontSize: 13, color: '#666' }}>
            Nenhum deployment carregado para este pipeline.
          </div>
        ) : (
          <div style={{ marginTop: 8, display: 'grid', gap: 10 }}>
            {deployments.map((dep, idx) => (
              <div
                key={`${dep.environmentName ?? 'env'}-${idx}`}
                style={{
                  border: '1px solid #ececec',
                  borderRadius: 10,
                  padding: '10px 12px',
                  background: '#fafafa',
                  fontSize: 12,
                  color: '#333',
                  lineHeight: 1.5,
                }}
              >
                <div>
                  <b>Ambiente:</b> {dep.environmentName || '-'}
                </div>
                <div>
                  <b>Configuração:</b> {dep.name || '-'}
                </div>
                <div>
                  <b>Replicas mín/máx:</b> {dep.minReplica ?? '-'} /{' '}
                  {dep.maxReplica ?? '-'}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section style={{ marginTop: 18 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#444' }}>
          Estrutura interna
        </div>

        <div
          style={{
            marginTop: 8,
            border: '1px solid #ececec',
            borderRadius: 10,
            padding: '10px 12px',
            background: '#fafafa',
            fontSize: 12,
            color: '#333',
            lineHeight: 1.6,
          }}
        >
          <div>
            <b>Total de tracks:</b> {trackEntries.length}
          </div>
          <div>
            <b>Total de steps:</b> {totalSteps}
          </div>
        </div>

        <div
          style={{
            marginTop: 10,
            display: 'flex',
            gap: 8,
          }}
        >
          <button
            onClick={() => setInternalViewMode('diagram')}
            style={{
              border:
                internalViewMode === 'diagram'
                  ? '1px solid #7f79bf'
                  : '1px solid #d0d5dd',
              background: internalViewMode === 'diagram' ? '#f3f0ff' : '#fff',
              color: '#333',
              borderRadius: 8,
              padding: '6px 10px',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: internalViewMode === 'diagram' ? 700 : 400,
            }}
          >
            Diagrama
          </button>

          <button
            onClick={() => setInternalViewMode('list')}
            style={{
              border:
                internalViewMode === 'list'
                  ? '1px solid #7f79bf'
                  : '1px solid #d0d5dd',
              background: internalViewMode === 'list' ? '#f3f0ff' : '#fff',
              color: '#333',
              borderRadius: 8,
              padding: '6px 10px',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: internalViewMode === 'list' ? 700 : 400,
            }}
          >
            Lista técnica
          </button>
        </div>

        {internalViewMode === 'diagram' ? (
          <PipelineInternalFlowView pipelineJson={pipelineJson} />
        ) : trackEntries.length === 0 ? (
          <div style={{ marginTop: 8, fontSize: 13, color: '#666' }}>
            Nenhuma track encontrada no flowSpec.
          </div>
        ) : (
          <div style={{ marginTop: 10, display: 'grid', gap: 12 }}>
            {trackEntries.map(([trackName, steps]) => (
              <div
                key={trackName}
                style={{
                  border: '1px solid #ececec',
                  borderRadius: 12,
                  background: '#fafafa',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    padding: '10px 12px',
                    borderBottom: '1px solid #ececec',
                    background: '#f3f4f7',
                  }}
                >
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 700,
                      color: '#222',
                      wordBreak: 'break-word',
                    }}
                  >
                    {trackName}
                  </div>
                  <div
                    style={{
                      marginTop: 2,
                      fontSize: 11,
                      color: '#666',
                    }}
                  >
                    {steps.length} step(s)
                  </div>
                </div>

                <div style={{ padding: 12, display: 'grid', gap: 10 }}>
                  {steps.map((step, index) => {
                    const relevantParams = getRelevantParams(step);

                    return (
                      <div
                        key={`${trackName}-${step.id ?? step.name ?? index}`}
                        style={{
                          border: '1px solid #e7e7e7',
                          borderRadius: 10,
                          background: '#fff',
                          padding: '10px 12px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                          }}
                        >
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: '#222',
                              wordBreak: 'break-word',
                            }}
                          >
                            {index + 1}. {getStepTitle(step)}
                          </div>

                          <div
                            style={{
                              flexShrink: 0,
                              border: '1px solid #d8d8d8',
                              borderRadius: 999,
                              padding: '2px 8px',
                              fontSize: 10,
                              color: '#555',
                              background: '#f7f7f7',
                              textTransform: 'lowercase',
                            }}
                          >
                            {getStepSubtitle(step)}
                          </div>
                        </div>

                        {step.id && (
                          <div
                            style={{
                              marginTop: 6,
                              fontSize: 11,
                              color: '#666',
                              wordBreak: 'break-all',
                            }}
                          >
                            <b>id:</b> {step.id}
                          </div>
                        )}

                        {relevantParams.length > 0 && (
                          <div
                            style={{
                              marginTop: 8,
                              display: 'grid',
                              gap: 4,
                            }}
                          >
                            {relevantParams.map((item) => (
                              <div
                                key={item.label}
                                style={{
                                  fontSize: 11,
                                  color: '#444',
                                  wordBreak: 'break-word',
                                }}
                              >
                                <b>{item.label}:</b> {item.value}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section style={{ marginTop: 18 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#444' }}>
          Resumo técnico
        </div>

        <div
          style={{
            marginTop: 8,
            border: '1px solid #ececec',
            borderRadius: 10,
            padding: '10px 12px',
            background: '#fafafa',
            fontSize: 12,
            color: '#333',
            lineHeight: 1.6,
          }}
        >
          <div>
            <b>Trigger type:</b> {data.triggerType || '-'}
          </div>
          <div>
            <b>Trigger event:</b> {data.triggerEvent || '-'}
          </div>
          <div>
            <b>Total de capabilities:</b> {capabilities.length}
          </div>
          <div>
            <b>Total de eventos publicados:</b> {publishedEvents.length}
          </div>
          <div>
            <b>Total de deployments:</b> {deployments.length}
          </div>
          <div>
            <b>Total de tracks:</b> {trackEntries.length}
          </div>
          <div>
            <b>Total de steps:</b> {totalSteps}
          </div>
        </div>
      </section>
    </aside>
  );
};