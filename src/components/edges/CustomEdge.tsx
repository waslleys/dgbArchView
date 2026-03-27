import React, { useState } from 'react';
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath } from 'reactflow';
import type { EdgeProps } from 'reactflow';

export const CustomEdge: React.FC<EdgeProps> = ({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  data,
  markerEnd,
  animated,
}) => {
  const [hovered, setHovered] = useState(false);
  const tooltip = (data as { tooltip?: string } | undefined)?.tooltip;

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const animatedStyle: React.CSSProperties = animated
    ? { ...style, strokeDasharray: 5, animation: 'dashdraw 0.5s linear infinite' }
    : (style ?? {});

  return (
    <>
      <BaseEdge path={edgePath} markerEnd={markerEnd} style={animatedStyle} />

      {/* Wide invisible hit area for hover detection */}
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={16}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ cursor: 'default' }}
      />

      <EdgeLabelRenderer>
        {hovered && tooltip && (
          <div
            className="nodrag nopan"
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              background: 'rgba(30,30,30,0.82)',
              color: '#fff',
              padding: '3px 8px',
              borderRadius: 5,
              fontSize: 10,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              zIndex: 1000,
            }}
          >
            {tooltip}
          </div>
        )}
      </EdgeLabelRenderer>
    </>
  );
};
