import React from 'react';
import type { PipelineJson, PipelineStep } from '../../types/pipeline';
import { getOrderedTrackEntries } from '../../utils/pipelineTracks';

type Props = {
  pipelineJson: PipelineJson | null;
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

function getRelevantTags(step: PipelineStep): string[] {
  const params = step.params || {};
  const tags: string[] = [];

  const candidates = [
    params.eventName,
    params.url,
    params.operation,
    params.remoteDirectory,
    params.method,
    params.bucket,
    params.fileName,
    params.queue,
    params.topic,
  ];

  candidates.forEach((value) => {
    if (value !== undefined && value !== null) {
      const text = String(value).trim();
      if (text) {
        tags.push(text);
      }
    }
  });

  return tags.slice(0, 3);
}

function getStepAccent(step: PipelineStep): {
  border: string;
  background: string;
  badgeBg: string;
} {
  if (step.type === 'capsule') {
    return {
      border: '#7f79bf',
      background: '#f3f0ff',
      badgeBg: '#7f79bf',
    };
  }

  if (step.type === 'connector' && step.name === 'event-publisher-connector') {
    return {
      border: '#1f6feb',
      background: '#eef5ff',
      badgeBg: '#1f6feb',
    };
  }

  if (step.type === 'connector' && step.name === 'db-connector-v2') {
    return {
      border: '#0f766e',
      background: '#ecfeff',
      badgeBg: '#0f766e',
    };
  }

  if (
    step.type === 'connector' &&
    step.name === 'digibee-storage-connector'
  ) {
    return {
      border: '#b45309',
      background: '#fff7ed',
      badgeBg: '#b45309',
    };
  }

  return {
    border: '#6b7280',
    background: '#f9fafb',
    badgeBg: '#6b7280',
  };
}

const Arrow: React.FC = () => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: '0 4px',
        color: '#8a8a8a',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          width: 18,
          height: 0,
          borderTop: '2px solid #c6c6c6',
        }}
      />
      <div
        style={{
          fontSize: 14,
          lineHeight: 1,
        }}
      >
        →
      </div>
    </div>
  );
};

const StepCard: React.FC<{
  step: PipelineStep;
  index: number;
}> = ({ step, index }) => {
  const accent = getStepAccent(step);
  const tags = getRelevantTags(step);

  return (
    <div
      style={{
        minWidth: 180,
        maxWidth: 220,
        border: `1px solid ${accent.border}`,
        background: accent.background,
        borderRadius: 12,
        padding: 10,
        boxShadow: '0 1px 0 rgba(0,0,0,0.04)',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: '#1f2937',
            lineHeight: 1.3,
            wordBreak: 'break-word',
          }}
        >
          {index + 1}. {getStepTitle(step)}
        </div>

        <div
          style={{
            flexShrink: 0,
            borderRadius: 999,
            padding: '2px 8px',
            fontSize: 10,
            color: '#fff',
            background: accent.badgeBg,
            textTransform: 'lowercase',
            whiteSpace: 'nowrap',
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
            color: '#667085',
            wordBreak: 'break-all',
          }}
        >
          {step.id}
        </div>
      )}

      {tags.length > 0 && (
        <div
          style={{
            marginTop: 8,
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
          }}
        >
          {tags.map((tag) => (
            <div
              key={tag}
              style={{
                maxWidth: '100%',
                border: '1px solid rgba(0,0,0,0.08)',
                background: '#fff',
                color: '#475467',
                fontSize: 10,
                lineHeight: 1.2,
                borderRadius: 999,
                padding: '4px 7px',
                wordBreak: 'break-word',
              }}
              title={tag}
            >
              {tag}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const PipelineInternalFlowView: React.FC<Props> = ({ pipelineJson }) => {
  const trackEntries = getOrderedTrackEntries(pipelineJson?.flowSpec);

  if (!pipelineJson) {
    return (
      <div style={{ marginTop: 8, fontSize: 13, color: '#666' }}>
        Pipeline JSON não disponível para desenhar o fluxo interno.
      </div>
    );
  }

  if (trackEntries.length === 0) {
    return (
      <div style={{ marginTop: 8, fontSize: 13, color: '#666' }}>
        Nenhuma track encontrada no flowSpec.
      </div>
    );
  }

  return (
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

          <div
            style={{
              padding: 12,
              overflowX: 'auto',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'stretch',
                minWidth: 'max-content',
              }}
            >
              {steps.map((step, index) => (
                <React.Fragment
                  key={`${trackName}-${step.id ?? step.name ?? index}`}
                >
                  <StepCard step={step} index={index} />
                  {index < steps.length - 1 && <Arrow />}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};