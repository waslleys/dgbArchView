import React, { useContext } from 'react';
import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { PipelineNodeData } from '../../types/pipeline';
import { CapabilityIcon } from './CapabilityIcon';
import { ThemeContext } from '../../theme';

const TRIGGER_COLORS: Record<string, string> = {
  api: '#2980b9',
  scheduler: '#e67e22',
  event: '#8e44ad',
};

function getTriggerColor(triggerType?: string): string {
  if (!triggerType) return '#7f79bf';
  const lower = triggerType.toLowerCase();
  if (lower.includes('api') || lower.includes('http')) return TRIGGER_COLORS.api;
  if (lower.includes('scheduler') || lower.includes('cron')) return TRIGGER_COLORS.scheduler;
  if (lower.includes('event')) return TRIGGER_COLORS.event;
  return '#7f79bf';
}

function getTriggerInitial(triggerType?: string): string {
  if (!triggerType) return 'P';
  const lower = triggerType.toLowerCase();
  if (lower.includes('api') || lower.includes('http')) return 'A';
  if (lower.includes('scheduler') || lower.includes('cron')) return 'S';
  if (lower.includes('event')) return 'E';
  return 'P';
}

export const PipelineNode: React.FC<NodeProps<PipelineNodeData>> = ({ data }) => {
  const { theme } = useContext(ThemeContext);
  const selected = data.selected as boolean | undefined;
  const label = data.label || data.pipeline;
  const triggerType = data.triggerType;
  const capabilities = data.capabilities ?? [];
  const dimmed = data.dimmed ?? false;

  const triggerColor = getTriggerColor(triggerType);
  const triggerInitial = getTriggerInitial(triggerType);

  return (
    <div
      style={{
        position: 'relative',
        width: 180,
        minHeight: 70,
        borderRadius: 14,
        border: selected
          ? `2px solid ${theme.cardSelectedBorder}`
          : `1.5px solid ${theme.cardBorder}`,
        background: selected ? theme.cardSelectedBg : theme.cardBg,
        boxShadow: selected
          ? `0 0 0 4px ${theme.isDark ? 'rgba(77,158,247,0.18)' : 'rgba(31,111,235,0.15)'}`
          : '2px 3px 0 rgba(0,0,0,0.10)',
        padding: capabilities.length > 0 ? '10px 10px 32px 10px' : '10px',
        color: theme.textPrimary,
        fontSize: 11,
        transition: 'all 0.15s ease',
        opacity: dimmed ? 0.2 : 1,
        borderLeft: `4px solid ${triggerColor}`,
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: '#2e4e68', width: 7, height: 7 }}
      />
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: '#2e4e68', width: 7, height: 7 }}
      />

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
        {/* Trigger initial badge */}
        <div
          title={triggerType ?? 'Pipeline'}
          style={{
            flexShrink: 0,
            width: 20,
            height: 20,
            borderRadius: 4,
            background: triggerColor,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 11,
            fontWeight: 700,
            marginTop: 1,
          }}
        >
          {triggerInitial}
        </div>

        {/* Pipeline name */}
        <div
          title={label}
          style={{
            flex: 1,
            fontSize: 12,
            fontWeight: 500,
            lineHeight: 1.3,
            color: theme.textPrimary,
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {label}
        </div>
      </div>

      {capabilities.length > 0 && (
        <div
          style={{
            position: 'absolute',
            left: 10,
            bottom: 6,
            display: 'flex',
            gap: 4,
            flexWrap: 'wrap',
            maxWidth: 'calc(100% - 20px)',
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
