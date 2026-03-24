import React from 'react';
import type { PipelineCapability } from '../../types/pipeline';

type Props = {
  searchText: string;
  onSearchTextChange: (value: string) => void;
  selectedCapability: PipelineCapability | 'all';
  onSelectedCapabilityChange: (value: PipelineCapability | 'all') => void;
  selectedEnvironment: string;
  onSelectedEnvironmentChange: (value: string) => void;
  capabilityOptions: PipelineCapability[];
  environmentOptions: string[];
  resultCount: number;
};

export const FilterBar: React.FC<Props> = ({
  searchText,
  onSearchTextChange,
  selectedCapability,
  onSelectedCapabilityChange,
  selectedEnvironment,
  onSelectedEnvironmentChange,
  capabilityOptions,
  environmentOptions,
  resultCount,
}) => {
  return (
    <div
      style={{
        padding: '10px 12px',
        borderBottom: '1px solid #ddd',
        background: '#fff',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        flexWrap: 'wrap',
      }}
    >
      <input
        type="text"
        placeholder="Buscar pipeline, trigger, evento, descrição..."
        value={searchText}
        onChange={(e) => onSearchTextChange(e.target.value)}
        style={{
          minWidth: 280,
          flex: '1 1 280px',
          border: '1px solid #ccc',
          borderRadius: 8,
          padding: '8px 10px',
          fontSize: 13,
        }}
      />

      <select
        value={selectedCapability}
        onChange={(e) =>
          onSelectedCapabilityChange(
            e.target.value as PipelineCapability | 'all'
          )
        }
        style={{
          border: '1px solid #ccc',
          borderRadius: 8,
          padding: '8px 10px',
          fontSize: 13,
          background: '#fff',
        }}
      >
        <option value="all">Todas as capabilities</option>
        {capabilityOptions.map((capability) => (
          <option key={capability} value={capability}>
            {capability}
          </option>
        ))}
      </select>

      <select
        value={selectedEnvironment}
        onChange={(e) => onSelectedEnvironmentChange(e.target.value)}
        style={{
          border: '1px solid #ccc',
          borderRadius: 8,
          padding: '8px 10px',
          fontSize: 13,
          background: '#fff',
        }}
      >
        <option value="all">Todos os ambientes</option>
        {environmentOptions.map((environment) => (
          <option key={environment} value={environment}>
            {environment}
          </option>
        ))}
      </select>

      <div
        style={{
          marginLeft: 'auto',
          fontSize: 12,
          color: '#555',
          whiteSpace: 'nowrap',
        }}
      >
        {resultCount} pipeline(s)
      </div>
    </div>
  );
};