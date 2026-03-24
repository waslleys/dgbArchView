import React from 'react';
import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { PipelineNodeData } from '../../types/pipeline';
import { CapabilityIcon } from './CapabilityIcon';

export const PipelineNode: React.FC<NodeProps<PipelineNodeData>> = ({
  data,
  selected,
}) => {
  const label = data.label || data.pipeline;
  const triggerType = data.triggerType;
  const triggerEvent = data.triggerEvent;
  const capabilities = data.capabilities ?? [];
  const deployments = data.deployments ?? [];

  const triggerText =
    triggerType || triggerEvent
      ? [triggerType, triggerEvent].filter(Boolean).join(' • ')
      : undefined;

  const triggerBadgeText = triggerType?.toLowerCase().includes('api')
    ? '(API)'
    : triggerType || 'PIPE';

  return (
    <div
      style={{
        position: 'relative',
        width: 250,
        minHeight: 130,
        borderRadius: 18,
        border: selected ? '2px solid #1f6feb' : '1.5px solid #3d3b6e',
        background: selected ? '#e7eefc' : '#dcd8eb',
        boxShadow: selected
          ? '0 0 0 4px rgba(31,111,235,0.15)'
          : '2px 3px 0 rgba(0,0,0,0.12)',
        padding: '12px 12px 38px 12px',
        color: '#1a1a1a',
        fontSize: 11,
        transition: 'all 0.15s ease',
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
          {triggerBadgeText}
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