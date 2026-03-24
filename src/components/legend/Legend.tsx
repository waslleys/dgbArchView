import React from 'react';
import { CapabilityIcon } from '../nodes/CapabilityIcon';
import type { PipelineCapability } from '../../types/pipeline';

const capabilityItems: { label: string; capability: PipelineCapability }[] = [
  { label: 'API', capability: 'api' },
  { label: 'Scheduler', capability: 'scheduler' },
  { label: 'Event Publisher', capability: 'eventPublisher' },
  { label: 'Event Consumer', capability: 'eventConsumer' },
  { label: 'DB Connector', capability: 'dbConnector' },
  { label: 'Storage Connector', capability: 'storageConnector' },
  { label: 'Capsule', capability: 'capsule' },
];

export const Legend: React.FC = () => {
  return (
    <div
      style={{
        padding: '10px 12px',
        borderBottom: '1px solid #ddd',
        background: '#fcfcfd',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div
        style={{
          fontSize: 12,
          fontWeight: 700,
          color: '#444',
        }}
      >
        Legenda
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        {capabilityItems.map((item) => (
          <div
            key={item.capability}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 8px',
              border: '1px solid #ececec',
              borderRadius: 10,
              background: '#fff',
            }}
          >
            <CapabilityIcon capability={item.capability} />
            <span
              style={{
                fontSize: 12,
                color: '#333',
                whiteSpace: 'nowrap',
              }}
            >
              {item.label}
            </span>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 16,
          alignItems: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <div
            style={{
              width: 36,
              height: 0,
              borderTop: '2px solid #1f6feb',
            }}
          />
          <span style={{ fontSize: 12, color: '#333' }}>Relação entre pipelines</span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <div
            style={{
              minWidth: 56,
              minHeight: 24,
              padding: '2px 8px',
              borderRadius: 4,
              background: '#7f79bf',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 10,
              fontWeight: 700,
            }}
          >
            API
          </div>
          <span style={{ fontSize: 12, color: '#333' }}>Trigger / tipo principal</span>
        </div>
      </div>
    </div>
  );
};