import React, { useContext, useMemo, useState } from 'react';
import type {
  PipelineJson,
  PipelineNodeData,
  PipelineStep,
} from '../../types/pipeline';
import { CapabilityIcon } from '../nodes/CapabilityIcon';
import { PipelineInternalFlowView } from './PipelineInternalFlowView';
import type { Node } from 'reactflow';
import { getOrderedTrackEntries } from '../../utils/pipelineTracks';
import { ThemeContext } from '../../theme';

type Props = {
  node: Node<PipelineNodeData> | null;
  pipelineJson: PipelineJson | null;
  onClose: () => void;
};

function getStepTitle(step: PipelineStep): string {
  if (step.type === 'capsule') return step.capsule || step.stepName || step.id || 'Capsule';
  return step.stepName || step.name || step.id || 'Step';
}

function getStepSubtitle(step: PipelineStep): string {
  if (step.type === 'capsule') return 'capsule';
  if (step.type === 'connector') return step.name || 'connector';
  return step.type || 'step';
}

function getRelevantParams(step: PipelineStep): Array<{ label: string; value: string }> {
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

export const PipelineDetailsPanel: React.FC<Props> = ({ node, pipelineJson, onClose }) => {
  const { theme } = useContext(ThemeContext);
  const [internalViewMode, setInternalViewMode] = useState<'diagram' | 'list'>('diagram');

  const internalStats = useMemo(() => {
    const trackEntries = getOrderedTrackEntries(pipelineJson?.flowSpec);
    const totalSteps = trackEntries.reduce((acc, [, steps]) => acc + (steps?.length ?? 0), 0);
    return { trackEntries, totalSteps };
  }, [pipelineJson]);

  const asideStyle: React.CSSProperties = {
    borderLeft: `1px solid ${theme.border}`,
    background: theme.elevatedBg,
    padding: 16,
    overflow: 'auto',
  };

  if (!node) {
    return (
      <aside style={asideStyle}>
        <div style={{ fontSize: 16, fontWeight: 700, color: theme.textPrimary }}>Detalhes do pipeline</div>
        <div style={{ marginTop: 14, fontSize: 13, color: theme.textMuted, lineHeight: 1.5 }}>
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

  const sectionCardStyle: React.CSSProperties = {
    border: `1px solid ${theme.borderLight}`,
    borderRadius: 10,
    padding: '10px 12px',
    background: theme.surfaceBg,
    fontSize: 12,
    color: theme.textSecondary,
    lineHeight: 1.6,
  };

  const pillStyle: React.CSSProperties = {
    border: `1px solid ${theme.borderLight}`,
    borderRadius: 10,
    padding: '6px 8px',
    background: theme.surfaceBg,
    fontSize: 12,
    color: theme.textSecondary,
    wordBreak: 'break-word',
  };

  return (
    <aside style={asideStyle}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: theme.textPrimary, lineHeight: 1.2, wordBreak: 'break-word' }}>
            {data.pipeline}
          </div>
          {(data.triggerType || data.triggerEvent) && (
            <div style={{ marginTop: 6, fontSize: 12, color: theme.textMuted, lineHeight: 1.4 }}>
              {[data.triggerType, data.triggerEvent].filter(Boolean).join(' • ')}
            </div>
          )}
        </div>
        <button onClick={onClose} style={{ border: `1px solid ${theme.border}`, background: theme.buttonBg, color: theme.textPrimary, borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 12 }}>
          Fechar
        </button>
      </div>

      {data.description && (
        <section style={{ marginTop: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: theme.textSecondary }}>Descrição</div>
          <div style={{ marginTop: 6, fontSize: 13, color: theme.textSecondary, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
            {data.description}
          </div>
        </section>
      )}

      <section style={{ marginTop: 18 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: theme.textSecondary }}>Capabilities</div>
        {capabilities.length === 0 ? (
          <div style={{ marginTop: 6, fontSize: 13, color: theme.textMuted }}>Nenhuma capability detectada.</div>
        ) : (
          <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {capabilities.map((capability) => (
              <div key={capability} style={{ display: 'flex', alignItems: 'center', gap: 8, ...pillStyle }}>
                <CapabilityIcon capability={capability} />
                <span style={{ fontSize: 12, color: theme.textSecondary }}>{capability}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section style={{ marginTop: 18 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: theme.textSecondary }}>Eventos publicados</div>
        {publishedEvents.length === 0 ? (
          <div style={{ marginTop: 6, fontSize: 13, color: theme.textMuted }}>Nenhum evento publicado detectado.</div>
        ) : (
          <div style={{ marginTop: 8, display: 'grid', gap: 8 }}>
            {publishedEvents.map((eventName) => (
              <div key={eventName} style={pillStyle}>{eventName}</div>
            ))}
          </div>
        )}
      </section>

      <section style={{ marginTop: 18 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: theme.textSecondary }}>Deployments</div>
        {deployments.length === 0 ? (
          <div style={{ marginTop: 6, fontSize: 13, color: theme.textMuted }}>Nenhum deployment carregado para este pipeline.</div>
        ) : (
          <div style={{ marginTop: 8, display: 'grid', gap: 10 }}>
            {deployments.map((dep, idx) => (
              <div key={`${dep.environmentName ?? 'env'}-${idx}`} style={sectionCardStyle}>
                <div><b>Ambiente:</b> {dep.environmentName || '-'}</div>
                <div><b>Configuração:</b> {dep.name || '-'}</div>
                <div><b>Replicas mín/máx:</b> {dep.minReplica ?? '-'} / {dep.maxReplica ?? '-'}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section style={{ marginTop: 18 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: theme.textSecondary }}>Estrutura interna</div>
        <div style={{ ...sectionCardStyle, marginTop: 8 }}>
          <div><b>Total de tracks:</b> {trackEntries.length}</div>
          <div><b>Total de steps:</b> {totalSteps}</div>
        </div>

        <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
          {(['diagram', 'list'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setInternalViewMode(mode)}
              style={{
                border: internalViewMode === mode ? `1px solid ${theme.accent}` : `1px solid ${theme.border}`,
                background: internalViewMode === mode ? (theme.isDark ? '#2d2763' : '#f3f0ff') : theme.buttonBg,
                color: theme.textPrimary,
                borderRadius: 8,
                padding: '6px 10px',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: internalViewMode === mode ? 700 : 400,
              }}
            >
              {mode === 'diagram' ? 'Diagrama' : 'Lista técnica'}
            </button>
          ))}
        </div>

        {internalViewMode === 'diagram' ? (
          <PipelineInternalFlowView pipelineJson={pipelineJson} />
        ) : trackEntries.length === 0 ? (
          <div style={{ marginTop: 8, fontSize: 13, color: theme.textMuted }}>Nenhuma track encontrada no flowSpec.</div>
        ) : (
          <div style={{ marginTop: 10, display: 'grid', gap: 12 }}>
            {trackEntries.map(([trackName, steps]) => (
              <div key={trackName} style={{ border: `1px solid ${theme.borderLight}`, borderRadius: 12, background: theme.surfaceBg, overflow: 'hidden' }}>
                <div style={{ padding: '10px 12px', borderBottom: `1px solid ${theme.borderLight}`, background: theme.elevatedBg }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: theme.textPrimary, wordBreak: 'break-word' }}>{trackName}</div>
                  <div style={{ marginTop: 2, fontSize: 11, color: theme.textMuted }}>{steps.length} step(s)</div>
                </div>
                <div style={{ padding: 12, display: 'grid', gap: 10 }}>
                  {steps.map((step, index) => {
                    const relevantParams = getRelevantParams(step);
                    return (
                      <div key={`${trackName}-${step.id ?? step.name ?? index}`} style={{ border: `1px solid ${theme.borderLight}`, borderRadius: 10, background: theme.elevatedBg, padding: '10px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, color: theme.textPrimary, wordBreak: 'break-word' }}>
                            {index + 1}. {getStepTitle(step)}
                          </div>
                          <div style={{ flexShrink: 0, border: `1px solid ${theme.borderLight}`, borderRadius: 999, padding: '2px 8px', fontSize: 10, color: theme.textMuted, background: theme.surfaceBg, textTransform: 'lowercase' }}>
                            {getStepSubtitle(step)}
                          </div>
                        </div>
                        {step.id && (
                          <div style={{ marginTop: 6, fontSize: 11, color: theme.textMuted, wordBreak: 'break-all' }}>
                            <b>id:</b> {step.id}
                          </div>
                        )}
                        {relevantParams.length > 0 && (
                          <div style={{ marginTop: 8, display: 'grid', gap: 4 }}>
                            {relevantParams.map((item) => (
                              <div key={item.label} style={{ fontSize: 11, color: theme.textSecondary, wordBreak: 'break-word' }}>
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
        <div style={{ fontSize: 12, fontWeight: 700, color: theme.textSecondary }}>Resumo técnico</div>
        <div style={{ ...sectionCardStyle, marginTop: 8 }}>
          <div><b>Trigger type:</b> {data.triggerType || '-'}</div>
          <div><b>Trigger event:</b> {data.triggerEvent || '-'}</div>
          <div><b>Total de capabilities:</b> {capabilities.length}</div>
          <div><b>Total de eventos publicados:</b> {publishedEvents.length}</div>
          <div><b>Total de deployments:</b> {deployments.length}</div>
          <div><b>Total de tracks:</b> {trackEntries.length}</div>
          <div><b>Total de steps:</b> {totalSteps}</div>
        </div>
      </section>
    </aside>
  );
};
