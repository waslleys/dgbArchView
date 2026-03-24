import React from 'react';
import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { PipelineCapability } from './flowBuilder';

type DeploymentInfo = {
  name?: string;
  minReplica?: number;
  maxReplica?: number;
  environmentName?: string;
};

const CapabilityIcon: React.FC<{ capability: PipelineCapability }> = ({
  capability,
}) => {
  const boxStyle: React.CSSProperties = {
    width: 28,
    height: 28,
    borderRadius: 6,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#5c5a9e',
    border: '1px solid rgba(255,255,255,0.35)',
    overflow: 'hidden',
  };

  const imgStyle: React.CSSProperties = {
    width: 18,
    height: 18,
    objectFit: 'contain',
    display: 'block',
  };

  if (capability === 'eventPublisher') {
    return (
      <div style={boxStyle} title="Event Publisher">
        <img src="/event-publisher.svg" alt="Event Publisher" style={imgStyle} />
      </div>
    );
  }

  if (capability === 'storageConnector') {
    return (
      <div style={boxStyle} title="Storage Connector">
        <img src="/digibee-storage.svg" alt="Storage Connector" style={imgStyle} />
      </div>
    );
  }

  if (capability === 'capsule') {
    return (
      <div style={boxStyle} title="Capsule">
        <img src="/capsula.png" alt="Capsule" style={imgStyle} />
      </div>
    );
  }

  if (capability === 'dbConnector') {
    return (
      <div style={boxStyle} title="DB Connector">
        <span
          style={{
            color: '#fff',
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: 0.2,
          }}
        >
          DB
        </span>
      </div>
    );
  }

  if (capability === 'scheduler') {
    return (
      <div style={boxStyle} title="Scheduler">
        <span
          style={{
            color: '#fff',
            fontSize: 13,
            lineHeight: 1,
          }}
        >
          ⟳
        </span>
      </div>
    );
  }

  return (
    <div style={boxStyle} title="API">
      <span
        style={{
          color: '#fff',
          fontSize: 9,
          fontWeight: 700,
          letterSpacing: 0.2,
        }}
      >
        API
      </span>
    </div>
  );
};

export const PipelineNode: React.FC<NodeProps> = ({ data }) => {
  const label = data.label || data.pipeline;
  const description = data.description as string | undefined;
  const triggerType = data.triggerType as string | undefined;
  const triggerEvent = data.triggerEvent as string | undefined;

  const capabilities = ((data.capabilities as PipelineCapability[] | undefined) ??
    []) as PipelineCapability[];

  const deployments = (data.deployments as DeploymentInfo[] | undefined) ?? [];

  const triggerText =
    triggerType || triggerEvent
      ? [triggerType, triggerEvent].filter(Boolean).join(' • ')
      : undefined;

  return (
    <div
      style={{
        position: 'relative',
        width: 250,
        minHeight: 130,
        borderRadius: 18,
        border: '1.5px solid #3d3b6e',
        background: '#dcd8eb',
        boxShadow: '2px 3px 0 rgba(0,0,0,0.12)',
        padding: '12px 12px 38px 12px',
        color: '#1a1a1a',
        fontSize: 11,
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: '#2e4e68', width: 8, height: 8 }}
      />

      <Handle
        type="source"
        position={Position.Right}
        style={{ background: '#2e4e68', width: 8, height: 8 }}
      />

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
        <div
          style={{
            minWidth: 56,
            minHeight: 34,
            padding: '4px 8px',
            borderRadius: 2,
            background: '#7f79bf',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 10,
            fontWeight: 700,
            textAlign: 'center',
          }}
        >
          {triggerType?.toLowerCase().includes('api') ? '(API)' : triggerType || 'PIPE'}
        </div>
      </div>

      <div
        style={{
          textAlign: 'center',
          fontWeight: 400,
          fontSize: 20,
          lineHeight: 1.05,
          color: '#1f1f1f',
          wordBreak: 'break-word',
        }}
      >
        {label}
      </div>

      {description && (
        <div
          style={{
            textAlign: 'center',
            marginTop: 4,
            fontSize: 10,
            opacity: 0.85,
            lineHeight: 1.25,
          }}
        >
          {description}
        </div>
      )}

      {triggerText && (
        <div
          style={{
            textAlign: 'center',
            marginTop: 6,
            fontSize: 10,
            color: '#333',
            lineHeight: 1.25,
            wordBreak: 'break-word',
          }}
        >
          {triggerText}
        </div>
      )}

      {deployments.length > 0 && (
        <div
          style={{
            marginTop: 8,
            paddingTop: 8,
            borderTop: '1px solid rgba(0,0,0,0.1)',
            display: 'grid',
            gap: 6,
          }}
        >
          {deployments.map((dep, idx) => (
            <div
              key={`${dep.environmentName ?? 'env'}-${idx}`}
              style={{
                background: 'rgba(255,255,255,0.5)',
                borderRadius: 8,
                padding: '6px 8px',
                fontSize: 10,
                lineHeight: 1.3,
              }}
            >
              <div>
                <b>Ambiente:</b> {dep.environmentName || '-'}
              </div>
              <div>
                <b>Config:</b> {dep.name || '-'}
              </div>
              <div>
                <b>Replicas:</b> {dep.minReplica ?? '-'} / {dep.maxReplica ?? '-'}
              </div>
            </div>
          ))}
        </div>
      )}

      {capabilities.length > 0 && (
        <div
          style={{
            position: 'absolute',
            left: 12,
            bottom: 8,
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            maxWidth: 'calc(100% - 24px)',
          }}
        >
          {capabilities.map((capability) => (
            <CapabilityIcon
              key={`${data.pipeline}-${capability}`}
              capability={capability}
            />
          ))}
        </div>
      )}
    </div>
  );
};