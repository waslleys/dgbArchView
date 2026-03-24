import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  useEdgesState,
  useNodesState,
} from 'reactflow';
import type {
  Edge,
  Node,
  NodeDragHandler,
  NodeMouseHandler,
  XYPosition,
} from 'reactflow';
import { toPng, toSvg } from 'html-to-image';
import 'reactflow/dist/style.css';
import { PipelineNode } from './components/nodes/PipelineNode';
import { FilterBar } from './components/filters/FilterBar';
import { Legend } from './components/legend/Legend';
import { PipelineDetailsPanel } from './components/sidepanel/PipelineDetailsPanel';
import { buildPipelineCardGraph } from './graph/buildPipelineCardGraph';
import { buildPipelineRelations } from './graph/buildPipelineRelations';
import { parseUploadedFileContent } from './parsers/parseUploadedFile';
import type {
  DeploymentJson,
  PipelineCapability,
  PipelineDeploymentView,
  PipelineJson,
  PipelineNodeData,
} from './types/pipeline';
import type { WorkspaceSnapshot } from './types/workspace';
import { downloadJson } from './utils/downloadJson';
import { readTextFile } from './utils/readTextFile';

type LoadedPipeline = {
  json: PipelineJson;
};

type NodePositionMap = Record<string, XYPosition>;

const nodeTypes = {
  pipeline: PipelineNode,
};

const LAYOUT_STORAGE_KEY = 'pipeline-visualizer-layout-v1';

function isValidWorkspaceSnapshot(value: unknown): value is WorkspaceSnapshot {
  if (!value || typeof value !== 'object') return false;

  const snapshot = value as Partial<WorkspaceSnapshot>;

  return (
    snapshot.version === 1 &&
    Array.isArray(snapshot.pipelines) &&
    typeof snapshot.deployments === 'object' &&
    snapshot.deployments !== null &&
    typeof snapshot.nodePositions === 'object' &&
    snapshot.nodePositions !== null &&
    typeof snapshot.filters === 'object' &&
    snapshot.filters !== null &&
    typeof snapshot.filters.searchText === 'string' &&
    typeof snapshot.filters.selectedEnvironment === 'string' &&
    typeof snapshot.filters.selectedCapability === 'string' &&
    (typeof snapshot.selectedNodeId === 'string' ||
      snapshot.selectedNodeId === null) &&
    typeof snapshot.exportedAt === 'string'
  );
}

const buttonStyle: React.CSSProperties = {
  border: '1px solid #ccc',
  background: '#fff',
  padding: '6px 10px',
  borderRadius: 8,
  cursor: 'pointer',
};

const App: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reactFlowWrapperRef = useRef<HTMLDivElement | null>(null);
  const workspaceInputRef = useRef<HTMLInputElement | null>(null);

  const [pipelines, setPipelines] = useState<LoadedPipeline[]>([]);
  const [deployments, setDeployments] = useState<
    Record<string, DeploymentJson[]>
  >({});
  const [searchText, setSearchText] = useState('');
  const [selectedCapability, setSelectedCapability] = useState<
    PipelineCapability | 'all'
  >('all');
  const [selectedEnvironment, setSelectedEnvironment] = useState<string>('all');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [nodePositions, setNodePositions] = useState<NodePositionMap>({});

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current) return;

      const target = event.target as globalThis.Node | null;
      if (!target) return;

      if (!containerRef.current.contains(target)) {
        setSelectedNodeId(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();

      reader.onload = () => {
        try {
          const parsed = parseUploadedFileContent(reader.result as string);

          if (parsed.kind === 'pipeline') {
            setPipelines((prev) => {
              const next = prev.filter(
                (item) => item.json.name !== parsed.data.name
              );
              return [...next, { json: parsed.data }];
            });
            return;
          }

          if (parsed.kind === 'deployment') {
            const dep = parsed.data;
            const envName =
              dep.activeConfiguration?.environment?.name ?? 'default';

            setDeployments((prev) => {
              const existingList = prev[dep.pipelineName] ?? [];
              const filtered = existingList.filter(
                (d) =>
                  (d.activeConfiguration?.environment?.name ?? 'default') !==
                  envName
              );

              return {
                ...prev,
                [dep.pipelineName]: [...filtered, dep],
              };
            });
          }
        } catch (err) {
          console.error(`Erro ao ler JSON do arquivo ${file.name}`, err);
          alert(`Erro ao ler JSON do arquivo ${file.name}`);
        }
      };

      reader.readAsText(file);
    });

    e.target.value = '';
  };

  const clearAll = () => {
    setPipelines([]);
    setDeployments({});
    setSearchText('');
    setSelectedCapability('all');
    setSelectedEnvironment('all');
    setSelectedNodeId(null);
    setNodePositions({});
    localStorage.removeItem(LAYOUT_STORAGE_KEY);
  };

  const saveLayout = () => {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(nodePositions));
      alert('Layout salvo com sucesso.');
    } catch (error) {
      console.error('Erro ao salvar layout', error);
      alert('Não foi possível salvar o layout.');
    }
  };

  const restoreLayout = () => {
    try {
      const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);

      if (!raw) {
        alert('Nenhum layout salvo foi encontrado.');
        return;
      }

      const parsed = JSON.parse(raw) as NodePositionMap;
      setNodePositions(parsed);
      alert('Layout restaurado com sucesso.');
    } catch (error) {
      console.error('Erro ao restaurar layout', error);
      alert('Não foi possível restaurar o layout salvo.');
    }
  };

  const resetLayout = () => {
    setNodePositions({});
  };

  const exportToPng = async () => {
    if (!reactFlowWrapperRef.current) {
      alert('Canvas não encontrado para exportação.');
      return;
    }

    try {
      const dataUrl = await toPng(reactFlowWrapperRef.current, {
        backgroundColor: '#f4f4f6',
        pixelRatio: 2,
        cacheBust: true,
      });

      const link = document.createElement('a');
      link.download = 'pipeline-visualizer.png';
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('Erro ao exportar PNG', error);
      alert('Não foi possível exportar o PNG.');
    }
  };

  const exportToSvg = async () => {
    if (!reactFlowWrapperRef.current) {
      alert('Canvas não encontrado para exportação.');
      return;
    }

    try {
      const dataUrl = await toSvg(reactFlowWrapperRef.current, {
        backgroundColor: '#f4f4f6',
        cacheBust: true,
      });

      const link = document.createElement('a');
      link.download = 'pipeline-visualizer.svg';
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('Erro ao exportar SVG', error);
      alert('Não foi possível exportar o SVG.');
    }
  };

  const exportWorkspace = () => {
    const snapshot: WorkspaceSnapshot = {
      version: 1,
      pipelines: pipelines.map((item) => item.json),
      deployments,
      nodePositions,
      filters: {
        searchText,
        selectedCapability,
        selectedEnvironment,
      },
      selectedNodeId,
      exportedAt: new Date().toISOString(),
    };

    downloadJson('pipeline-workspace.json', snapshot);
  };

  const importWorkspaceFromFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const content = await readTextFile(file);
      const parsed = JSON.parse(content) as unknown;

      if (!isValidWorkspaceSnapshot(parsed)) {
        alert('O arquivo selecionado não é um workspace válido.');
        return;
      }

      setPipelines(parsed.pipelines.map((json) => ({ json })));
      setDeployments(parsed.deployments);
      setNodePositions(parsed.nodePositions);
      setSearchText(parsed.filters.searchText);
      setSelectedCapability(parsed.filters.selectedCapability);
      setSelectedEnvironment(parsed.filters.selectedEnvironment);
      setSelectedNodeId(parsed.selectedNodeId);

      localStorage.setItem(
        LAYOUT_STORAGE_KEY,
        JSON.stringify(parsed.nodePositions)
      );

      alert('Workspace importado com sucesso.');
    } catch (error) {
      console.error('Erro ao importar workspace', error);
      alert('Não foi possível importar o workspace.');
    } finally {
      e.target.value = '';
    }
  };

  const openWorkspaceImport = () => {
    workspaceInputRef.current?.click();
  };

  const graphData = useMemo(() => {
    if (pipelines.length === 0) {
      return {
        nodes: [] as Node<PipelineNodeData>[],
        edges: [] as Edge[],
      };
    }

    const baseGraph = buildPipelineCardGraph(pipelines.map((item) => item.json));

    const enrichedNodes: Node<PipelineNodeData>[] = baseGraph.nodes.map((node) => {
      if (node.type !== 'pipeline') return node;

      const pipelineKey = String(node.data.pipeline || '').trim();
      const deps = deployments[pipelineKey] ?? [];

      const deploymentViews: PipelineDeploymentView[] = deps.map((dep) => {
        const cfg = dep.activeConfiguration;

        return {
          environmentName: cfg?.environment?.name,
          name: cfg?.name,
          minReplica: cfg?.minReplicaCount,
          maxReplica: cfg?.replicaCount,
        };
      });

      return {
        ...node,
        position: nodePositions[node.id] ?? node.position,
        data: {
          ...node.data,
          deployments: deploymentViews,
        },
      };
    });

    const edges = buildPipelineRelations(enrichedNodes);

    return {
      nodes: enrichedNodes,
      edges,
    };
  }, [pipelines, deployments, nodePositions]);

  const capabilityOptions = useMemo(() => {
    const all = new Set<PipelineCapability>();

    graphData.nodes.forEach((node) => {
      (node.data.capabilities ?? []).forEach((capability) => all.add(capability));
    });

    return Array.from(all).sort();
  }, [graphData.nodes]);

  const environmentOptions = useMemo(() => {
    const all = new Set<string>();

    graphData.nodes.forEach((node) => {
      (node.data.deployments ?? []).forEach((dep) => {
        if (dep.environmentName) {
          all.add(dep.environmentName);
        }
      });
    });

    return Array.from(all).sort();
  }, [graphData.nodes]);

  const filteredGraph = useMemo(() => {
    const normalizedSearch = searchText.trim().toLowerCase();

    const filteredNodes = graphData.nodes.filter((node) => {
      const data = node.data;

      const matchesText =
        normalizedSearch.length === 0 ||
        [
          data.pipeline,
          data.description,
          data.triggerType,
          data.triggerEvent,
          ...(data.publishedEvents ?? []),
          ...(data.capabilities ?? []),
          ...((data.deployments ?? []).flatMap((dep) => [
            dep.environmentName,
            dep.name,
          ]) as (string | undefined)[]),
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(normalizedSearch)
          );

      const matchesCapability =
        selectedCapability === 'all' ||
        (data.capabilities ?? []).includes(selectedCapability);

      const matchesEnvironment =
        selectedEnvironment === 'all' ||
        (data.deployments ?? []).some(
          (dep) => dep.environmentName === selectedEnvironment
        );

      return matchesText && matchesCapability && matchesEnvironment;
    });

    const visibleIds = new Set(filteredNodes.map((node) => node.id));

    const filteredEdges = graphData.edges.filter(
      (edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target)
    );

    const highlightedNodes = filteredNodes.map((node) => {
      const isSelected = selectedNodeId === node.id;

      return {
        ...node,
        selected: isSelected,
        data: {
          ...node.data,
          selected: isSelected,
        },
      };
    });

    return {
      nodes: highlightedNodes,
      edges: filteredEdges,
    };
  }, [
    graphData.nodes,
    graphData.edges,
    searchText,
    selectedCapability,
    selectedEnvironment,
    selectedNodeId,
  ]);

  const selectedNode = useMemo(() => {
    return (
      filteredGraph.nodes.find((node) => node.id === selectedNodeId) ??
      graphData.nodes.find((node) => node.id === selectedNodeId) ??
      null
    );
  }, [filteredGraph.nodes, graphData.nodes, selectedNodeId]);

  const selectedPipelineJson = useMemo(() => {
    if (!selectedNode) return null;

    return (
      pipelines.find((item) => item.json.name === selectedNode.data.pipeline)?.json ??
      null
    );
  }, [pipelines, selectedNode]);

  const [nodes, setNodes, onNodesChange] = useNodesState(filteredGraph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(filteredGraph.edges);

  useEffect(() => {
    setNodes(filteredGraph.nodes);
    setEdges(filteredGraph.edges);
  }, [filteredGraph.nodes, filteredGraph.edges, setNodes, setEdges]);

  useEffect(() => {
    if (!selectedNodeId) return;

    const exists = graphData.nodes.some((node) => node.id === selectedNodeId);
    if (!exists) {
      setSelectedNodeId(null);
    }
  }, [graphData.nodes, selectedNodeId]);

  const handleNodeClick: NodeMouseHandler = (_, node) => {
    setSelectedNodeId(node.id);
  };

  const handleNodeDragStop: NodeDragHandler = (_, node) => {
    setNodePositions((prev) => ({
      ...prev,
      [node.id]: node.position,
    }));
  };

  return (
    <div
      ref={containerRef}
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#f4f4f6',
      }}
    >
      <div
        style={{
          padding: 10,
          borderBottom: '1px solid #ddd',
          background: '#fafafa',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <input
          type="file"
          accept="application/json"
          multiple
          onChange={handleFilesChange}
        />

        <input
          ref={workspaceInputRef}
          type="file"
          accept="application/json"
          onChange={importWorkspaceFromFile}
          style={{ display: 'none' }}
        />

        <button onClick={clearAll} style={buttonStyle}>
          Limpar tudo
        </button>

        <button onClick={saveLayout} style={buttonStyle}>
          Salvar layout
        </button>

        <button onClick={restoreLayout} style={buttonStyle}>
          Restaurar layout
        </button>

        <button onClick={resetLayout} style={buttonStyle}>
          Reset layout
        </button>

        <button onClick={exportToPng} style={buttonStyle}>
          Exportar PNG
        </button>

        <button onClick={exportToSvg} style={buttonStyle}>
          Exportar SVG
        </button>

        <button onClick={exportWorkspace} style={buttonStyle}>
          Exportar workspace
        </button>

        <button onClick={openWorkspaceImport} style={buttonStyle}>
          Importar workspace
        </button>

        <span style={{ fontSize: 13, color: '#444' }}>
          {pipelines.length === 0
            ? 'Faça upload de um ou mais arquivos JSON de pipeline e/ou deployment'
            : `${pipelines.length} pipeline(s) carregado(s)`}
        </span>
      </div>

      <FilterBar
        searchText={searchText}
        onSearchTextChange={setSearchText}
        selectedCapability={selectedCapability}
        onSelectedCapabilityChange={setSelectedCapability}
        selectedEnvironment={selectedEnvironment}
        onSelectedEnvironmentChange={setSelectedEnvironment}
        capabilityOptions={capabilityOptions}
        environmentOptions={environmentOptions}
        resultCount={filteredGraph.nodes.length}
      />

      <Legend />

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: selectedNode ? '1fr 360px' : '1fr',
          transition: 'grid-template-columns 0.2s ease',
          minHeight: 0,
        }}
      >
        <div style={{ minWidth: 0 }} ref={reactFlowWrapperRef}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={handleNodeClick}
            onNodeDragStop={handleNodeDragStop}
            onPaneClick={() => setSelectedNodeId(null)}
            fitView
            fitViewOptions={{ padding: 0.2 }}
          >
            <Background />
            <Controls />
          </ReactFlow>
        </div>

        {selectedNode && (
          <PipelineDetailsPanel
            node={selectedNode}
            pipelineJson={selectedPipelineJson}
            onClose={() => setSelectedNodeId(null)}
          />
        )}
      </div>
    </div>
  );
};

export default App;