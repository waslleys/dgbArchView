import React, { useContext } from 'react';
import type { NodeProps } from 'reactflow';
import type { GroupNodeData } from '../../types/pipeline';
import { ThemeContext } from '../../theme';

export const GroupNode: React.FC<NodeProps<GroupNodeData>> = ({ data }) => {
  const { theme } = useContext(ThemeContext);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 12,
        border: `2px solid ${theme.border}`,
        background: theme.isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          padding: '6px 12px',
          borderBottom: `1px solid ${theme.borderLight}`,
          fontSize: 11,
          fontWeight: 700,
          color: theme.textMuted,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
        }}
      >
        {data.label}
      </div>
    </div>
  );
};
