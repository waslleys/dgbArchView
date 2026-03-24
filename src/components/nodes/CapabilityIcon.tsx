import React from 'react';
import type { PipelineCapability } from '../../types/pipeline';

type Props = {
  capability: PipelineCapability;
};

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

export const CapabilityIcon: React.FC<Props> = ({ capability }) => {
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

  if (capability === 'eventConsumer') {
    return (
      <div style={boxStyle} title="Event Consumer">
        <span
          style={{
            color: '#fff',
            fontSize: 12,
            fontWeight: 700,
            lineHeight: 1,
          }}
        >
          EV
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