import React, { useContext } from 'react';
import { CapabilityIcon } from '../nodes/CapabilityIcon';
import type { PipelineCapability } from '../../types/pipeline';
import { ThemeContext } from '../../theme';

const capabilityItems: { label: string; capability: PipelineCapability }[] = [
  { label: 'Event Publisher', capability: 'eventPublisher' },
  { label: 'DB Connector', capability: 'dbConnector' },
  { label: 'Storage Connector', capability: 'storageConnector' },
  { label: 'Capsule', capability: 'capsule' },
];

const TRIGGER_STRIPE_ITEMS = [
  { label: 'API / HTTP', color: '#2980b9' },
  { label: 'Scheduler / Cron', color: '#e67e22' },
  { label: 'Event Consumer', color: '#8e44ad' },
  { label: 'Outro', color: '#7f79bf' },
];

const EDGE_ITEMS = [
  { label: 'Automática', color: '#1a1a1a' },
  { label: 'Sugestão (template)', color: '#e67e22' },
  { label: 'Manual', color: '#27ae60' },
];

export const Legend: React.FC = () => {
  const { theme } = useContext(ThemeContext);

  return (
    <div
      style={{
        padding: '8px 12px',
        borderBottom: `1px solid ${theme.border}`,
        background: theme.surfaceBg,
        display: 'flex',
        flexWrap: 'wrap',
        gap: 16,
        alignItems: 'center',
      }}
    >
      <span style={{ fontSize: 11, fontWeight: 700, color: theme.textMuted, whiteSpace: 'nowrap' }}>
        Legenda:
      </span>

      {/* Capability components */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {capabilityItems.map((item) => (
          <div
            key={item.capability}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 7px',
              border: `1px solid ${theme.borderLight}`,
              borderRadius: 8,
              background: theme.elevatedBg,
            }}
          >
            <CapabilityIcon capability={item.capability} />
            <span style={{ fontSize: 11, color: theme.textSecondary, whiteSpace: 'nowrap' }}>
              {item.label}
            </span>
          </div>
        ))}
      </div>

      <div style={{ width: 1, height: 20, background: theme.border, flexShrink: 0 }} />

      {/* Trigger types (left border stripe) */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        {TRIGGER_STRIPE_ITEMS.map((item) => (
          <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 4, height: 18, borderRadius: 2, background: item.color, flexShrink: 0 }} />
            <span style={{ fontSize: 11, color: theme.textSecondary, whiteSpace: 'nowrap' }}>{item.label}</span>
          </div>
        ))}
      </div>

      <div style={{ width: 1, height: 20, background: theme.border, flexShrink: 0 }} />

      {/* Edge types */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        {EDGE_ITEMS.map((item) => (
          <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 28, height: 0, borderTop: `2px solid ${item.color}` }} />
            <span style={{ fontSize: 11, color: theme.textSecondary, whiteSpace: 'nowrap' }}>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
