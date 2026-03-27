import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  addEdge,
  useEdgesState,
  useNodesState,
} from 'reactflow';
import type {
  Connection,
  Edge,
  Node,
  NodeDragHandler,
  NodeMouseHandler,
  XYPosition,
} from 'reactflow';
import { toPng, toSvg } from 'html-to-image';
import 'reactflow/dist/style.css';
import { PipelineNode } from './components/nodes/PipelineNode';
import { GroupNode } from './components/nodes/GroupNode';
import { CustomEdge } from './components/edges/CustomEdge';
import { FilterBar } from './components/filters/FilterBar';
import { Legend } from './components/legend/Legend';
import { PipelineDetailsPanel } from './components/sidepanel/PipelineDetailsPanel';
import { buildPipelineCardGraph } from './graph/buildPipelineCardGraph';
import { buildPipelineRelations } from './graph/buildPipelineRelations';
import { buildSuggestedRelations } from './graph/buildSuggestedRelations';
import { applyGroupedDagreLayout } from './graph/dagreLayout';
import { parseUploadedFileContent } from './parsers/parseUploadedFile';
import type {
  DeploymentJson,
  GroupNodeData,
  PipelineCapability,
  PipelineDeploymentView,
  PipelineJson,
  PipelineNodeData,
} from './types/pipeline';
import type { ManualEdgeSnapshot, WorkspaceSnapshot } from './types/workspace';
import { downloadJson } from './utils/downloadJson';
import { readTextFile } from './utils/readTextFile';
import { ThemeContext, ThemeProvider } from './theme';

type LoadedPipeline = {
  json: PipelineJson;
};

type NodePositionEntry = XYPosition & { width?: number; height?: number };
type NodePositionMap = Record<string, NodePositionEntry>;

const nodeTypes = {
  pipeline: PipelineNode,
  group: GroupNode,
};

const edgeTypes = {
  custom: CustomEdge,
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

const AppInner: React.FC = () => {
  const { theme, toggleDark } = useContext(ThemeContext);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reactFlowWrapperRef = useRef<HTMLDivElement | null>(null);
  const workspaceInputRef = useRef<HTMLInputElement | null>(null);

  const [pipelines, setPipelines] = useState<LoadedPipeline[]>([]);
  const [deployments, setDeployments] = useState<Record<string, DeploymentJson[]>>({});
  const [searchText, setSearchText] = useState('');
  const [selectedCapability, setSelectedCapability] = useState<PipelineCapability | 'all'>('all');
  const [selectedEnvironment, setSelectedEnvironment] = useState<string>('all');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [nodePositions, setNodePositions] = useState<NodePositionMap>({});
  const [manualEdges, setManualEdges] = useState<Edge[]>([]);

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
    return () => document.removeEventListener('mousedown', handleClickOutside);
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
              const next = prev.filter((item) => item.json.name !== parsed.data.name);
              return [...next, { json: parsed.data }];
            });
            return;
          }
          if (parsed.kind === 'deployment') {
            const dep = parsed.data;
            const envName = dep.activeConfiguration?.environment?.name ?? 'default';
            setDeployments((prev) => {
              const existingList = prev[dep.pipelineName] ?? [];
              const filtered = existingList.filter(
                (d) => (d.activeConfiguration?.environment?.name ?? 'default') !== envName
              );
              return { ...prev, [dep.pipelineName]: [...filtered, dep] };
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
    setManualEdges([]);
    localStorage.removeItem(LAYOUT_STORAGE_KEY);
  };

  const handleConnect = (connection: Connection) => {
    setManualEdges((prev) =>
      addEdge(
        {
          ...connection,
          id: `manual-${connection.source}-${connection.target}-${Date.now()}`,
          type: 'custom',
          animated: false,
          deletable: true,
          data: { tooltip: 'manual' },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#27ae60', width: 14, height: 14 },
          style: { stroke: '#27ae60', strokeWidth: 1.5 },
        },
        prev
      )
    );
  };

  const handleEdgesDelete = (deletedEdges: Edge[]) => {
    const deletedIds = new Set(deletedEdges.map((e) => e.id));
    setManualEdges((prev) => prev.filter((e) => !deletedIds.has(e.id)));
  };

  const saveLayout = () => {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(nodePositions));
      alert('Layout salvo com sucesso.');
    } catch {
      alert('Não foi possível salvar o layout.');
    }
  };

  const restoreLayout = () => {
    try {
      const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
      if (!raw) { alert('Nenhum layout salvo foi encontrado.'); return; }
      setNodePositions(JSON.parse(raw) as NodePositionMap);
      alert('Layout restaurado com sucesso.');
    } catch {
      alert('Não foi possível restaurar o layout salvo.');
    }
  };

  const resetLayout = () => setNodePositions({});

  const exportToPng = async () => {
    if (!reactFlowWrapperRef.current) { alert('Canvas não encontrado para exportação.'); return; }
    try {
      const dataUrl = await toPng(reactFlowWrapperRef.current, { backgroundColor: theme.bg, pixelRatio: 2, cacheBust: true });
      const link = document.createElement('a');
      link.download = 'pipeline-visualizer.png';
      link.href = dataUrl;
      link.click();
    } catch {
      alert('Não foi possível exportar o PNG.');
    }
  };

  const exportToSvg = async () => {
    if (!reactFlowWrapperRef.current) { alert('Canvas não encontrado para exportação.'); return; }
    try {
      const dataUrl = await toSvg(reactFlowWrapperRef.current, { backgroundColor: theme.bg, cacheBust: true });
      const link = document.createElement('a');
      link.download = 'pipeline-visualizer.svg';
      link.href = dataUrl;
      link.click();
    } catch {
      alert('Não foi possível exportar o SVG.');
    }
  };

  const exportWorkspace = () => {
    const snapshot: WorkspaceSnapshot = {
      version: 1,
      pipelines: pipelines.map((item) => item.json),
      deployments,
      nodePositions,
      filters: { searchText, selectedCapability, selectedEnvironment },
      selectedNodeId,
      manualEdges: manualEdges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle,
        targetHandle: e.targetHandle,
      } satisfies ManualEdgeSnapshot)),
      exportedAt: new Date().toISOString(),
    };
    downloadJson('pipeline-workspace.json', snapshot);
  };

  const importWorkspaceFromFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await readTextFile(file);
      const parsed = JSON.parse(content) as unknown;
      if (!isValidWorkspaceSnapshot(parsed)) { alert('O arquivo selecionado não é um workspace válido.'); return; }
      setPipelines(parsed.pipelines.map((json) => ({ json })));
      setDeployments(parsed.deployments);
      setNodePositions(parsed.nodePositions);
      setSearchText(parsed.filters.searchText);
      setSelectedCapability(parsed.filters.selectedCapability);
      setSelectedEnvironment(parsed.filters.selectedEnvironment);
      setSelectedNodeId(parsed.selectedNodeId);
      setManualEdges(
        (parsed.manualEdges ?? []).map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle,
          targetHandle: e.targetHandle,
          type: 'custom',
          animated: false,
          deletable: true,
          data: { tooltip: 'manual' },
          markerEnd: { type: MarkerType.ArrowClosed, color: '#27ae60', width: 14, height: 14 },
          style: { stroke: '#27ae60', strokeWidth: 1.5 },
        }))
      );
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(parsed.nodePositions));
      alert('Workspace importado com sucesso.');
    } catch {
      alert('Não foi possível importar o workspace.');
    } finally {
      e.target.value = '';
    }
  };

  const openWorkspaceImport = () => workspaceInputRef.current?.click();

  // Build graph: groupNodes + pipelineNodes with deployments and counts
  const graphData = useMemo(() => {
    if (pipelines.length === 0) {
      return {
        groupNodes: [] as Node<GroupNodeData>[],
        pipelineNodes: [] as Node<PipelineNodeData>[],
        edges: [] as Edge[],
      };
    }

    const { groupNodes: rawGroups, pipelineNodes: rawPipelines } = buildPipelineCardGraph(
      pipelines.map((item) => item.json)
    );

    // Apply saved positions/sizes to group nodes
    const groupNodes: Node<GroupNodeData>[] = rawGroups.map((group) => {
      const saved = nodePositions[group.id];
      if (!saved) return group;
      return {
        ...group,
        position: { x: saved.x, y: saved.y },
        style: saved.width
          ? { ...group.style, width: saved.width, height: saved.height }
          : group.style,
      };
    });

    // Apply saved positions + deployments to pipeline nodes
    const enrichedPipelines: Node<PipelineNodeData>[] = rawPipelines.map((node) => {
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
      const savedPos = nodePositions[node.id];
      return {
        ...node,
        position: savedPos ? { x: savedPos.x, y: savedPos.y } : node.position,
        data: { ...node.data, deployments: deploymentViews },
      };
    });

    const edges = buildPipelineRelations(enrichedPipelines);

    // Compute connection counts
    const incomingCount: Record<string, number> = {};
    const outgoingCount: Record<string, number> = {};
    edges.forEach((edge) => {
      outgoingCount[edge.source] = (outgoingCount[edge.source] ?? 0) + 1;
      incomingCount[edge.target] = (incomingCount[edge.target] ?? 0) + 1;
    });

    const pipelineNodes = enrichedPipelines.map((node) => ({
      ...node,
      data: {
        ...node.data,
        incomingConnections: incomingCount[node.id] ?? 0,
        outgoingConnections: outgoingCount[node.id] ?? 0,
      },
    }));

    return { groupNodes, pipelineNodes, edges };
  }, [pipelines, deployments, nodePositions]);

  const applyAutoLayout = () => {
    const allConfirmedEdges = [...graphData.edges, ...manualEdges];
    const suggested = buildSuggestedRelations(graphData.pipelineNodes, allConfirmedEdges);
    const allEdges = [...allConfirmedEdges, ...suggested];

    const allNodes: Node[] = [...graphData.groupNodes, ...graphData.pipelineNodes];
    const { nodes: laid, groupSizes } = applyGroupedDagreLayout(allNodes, allEdges, 'LR');

    const newPositions: NodePositionMap = {};
    laid.forEach((n) => {
      const entry: NodePositionEntry = { x: n.position.x, y: n.position.y };
      const size = groupSizes[n.id];
      if (size) {
        entry.width = size.width;
        entry.height = size.height;
      }
      newPositions[n.id] = entry;
    });
    setNodePositions(newPositions);
  };

  const capabilityOptions = useMemo(() => {
    const all = new Set<PipelineCapability>();
    graphData.pipelineNodes.forEach((node) => (node.data.capabilities ?? []).forEach((c) => all.add(c)));
    return Array.from(all).sort();
  }, [graphData.pipelineNodes]);

  const environmentOptions = useMemo(() => {
    const all = new Set<string>();
    graphData.pipelineNodes.forEach((node) => {
      (node.data.deployments ?? []).forEach((dep) => { if (dep.environmentName) all.add(dep.environmentName); });
    });
    return Array.from(all).sort();
  }, [graphData.pipelineNodes]);

  const filteredGraph = useMemo(() => {
    const normalizedSearch = searchText.trim().toLowerCase();

    const filteredPipelines = graphData.pipelineNodes.filter((node) => {
      const data = node.data;
      const matchesText =
        normalizedSearch.length === 0 ||
        [data.pipeline, data.description, data.triggerType, data.triggerEvent,
          ...(data.publishedEvents ?? []),
          ...(data.capabilities ?? []),
          ...((data.deployments ?? []).flatMap((dep) => [dep.environmentName, dep.name]) as (string | undefined)[]),
        ].filter(Boolean).some((value) => String(value).toLowerCase().includes(normalizedSearch));

      const matchesCapability =
        selectedCapability === 'all' || (data.capabilities ?? []).includes(selectedCapability);

      const matchesEnvironment =
        selectedEnvironment === 'all' ||
        (data.deployments ?? []).some((dep) => dep.environmentName === selectedEnvironment);

      return matchesText && matchesCapability && matchesEnvironment;
    });

    const visibleIds = new Set(filteredPipelines.map((node) => node.id));

    // Include only groups that have at least one visible child
    const visibleGroupIds = new Set<string>();
    filteredPipelines.forEach((n) => {
      const parentId = (n as any).parentNode as string | undefined;
      if (parentId) visibleGroupIds.add(parentId);
    });
    const filteredGroups = graphData.groupNodes.filter((g) => visibleGroupIds.has(g.id));

    const autoEdges = graphData.edges.map((e) => ({ ...e, deletable: false }));
    const visibleManualEdges = manualEdges
      .filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target))
      .map((e) => ({ ...e, deletable: true }));
    const allConfirmedEdges = [
      ...autoEdges.filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target)),
      ...visibleManualEdges,
    ];
    const suggestedEdges = buildSuggestedRelations(filteredPipelines, allConfirmedEdges)
      .filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target));
    const filteredEdges = [...allConfirmedEdges, ...suggestedEdges];

    // Compute neighbors of selected node
    const neighborIds = new Set<string>();
    if (selectedNodeId) {
      filteredEdges.forEach((edge) => {
        if (edge.source === selectedNodeId) neighborIds.add(edge.target);
        if (edge.target === selectedNodeId) neighborIds.add(edge.source);
      });
    }

    const highlightedPipelines = filteredPipelines.map((node) => {
      const isSelected = selectedNodeId === node.id;
      const isNeighbor = neighborIds.has(node.id);
      const dimmed = selectedNodeId !== null && !isSelected && !isNeighbor;
      return {
        ...node,
        selected: isSelected,
        data: { ...node.data, selected: isSelected, dimmed },
      };
    });

    const highlightedEdges = filteredEdges.map((edge) => {
      const isConnected =
        selectedNodeId === null ||
        edge.source === selectedNodeId ||
        edge.target === selectedNodeId;
      return {
        ...edge,
        style: {
          ...edge.style,
          opacity: isConnected ? 1 : 0.1,
        },
      };
    });

    // Group nodes must come before their children in the ReactFlow nodes array
    return {
      nodes: [...filteredGroups, ...highlightedPipelines] as Node[],
      edges: highlightedEdges,
    };
  }, [graphData.groupNodes, graphData.pipelineNodes, graphData.edges, manualEdges, searchText, selectedCapability, selectedEnvironment, selectedNodeId]);

  const selectedNode = useMemo(() => {
    return (
      graphData.pipelineNodes.find((node) => node.id === selectedNodeId) ?? null
    );
  }, [graphData.pipelineNodes, selectedNodeId]);

  const selectedPipelineJson = useMemo(() => {
    if (!selectedNode) return null;
    return pipelines.find((item) => item.json.name === selectedNode.data.pipeline)?.json ?? null;
  }, [pipelines, selectedNode]);

  const [nodes, setNodes, onNodesChange] = useNodesState(filteredGraph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(filteredGraph.edges);

  useEffect(() => {
    setNodes(filteredGraph.nodes);
    setEdges(filteredGraph.edges);
  }, [filteredGraph.nodes, filteredGraph.edges, setNodes, setEdges]);

  useEffect(() => {
    if (!selectedNodeId) return;
    const exists = graphData.pipelineNodes.some((node) => node.id === selectedNodeId);
    if (!exists) setSelectedNodeId(null);
  }, [graphData.pipelineNodes, selectedNodeId]);

  const handleNodeClick: NodeMouseHandler = (_, node) => {
    if (node.type === 'group') return;
    setSelectedNodeId(node.id);
  };

  const handleNodeDragStop: NodeDragHandler = (_, node) => {
    setNodePositions((prev) => {
      const existing = prev[node.id] ?? {};
      return { ...prev, [node.id]: { ...existing, x: node.position.x, y: node.position.y } };
    });
  };

  const btnStyle: React.CSSProperties = {
    border: `1px solid ${theme.border}`,
    background: theme.buttonBg,
    color: theme.textPrimary,
    padding: '5px 10px',
    borderRadius: 7,
    cursor: 'pointer',
    fontSize: 12,
    whiteSpace: 'nowrap',
  };

  const btnGroupStyle: React.CSSProperties = {
    display: 'flex',
    gap: 5,
    alignItems: 'center',
  };

  const dividerStyle: React.CSSProperties = {
    width: 1,
    height: 22,
    background: theme.border,
    flexShrink: 0,
  };

  return (
    <div
      ref={containerRef}
      style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', background: theme.bg }}
    >
      {/* Toolbar */}
      <div
        style={{
          padding: '8px 12px',
          borderBottom: `1px solid ${theme.border}`,
          background: theme.surfaceBg,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        {/* Arquivo */}
        <div style={btnGroupStyle}>
          <label style={{ ...btnStyle, display: 'inline-block' }}>
            Carregar JSONs
            <input type="file" accept="application/json" multiple onChange={handleFilesChange} style={{ display: 'none' }} />
          </label>
          <button onClick={openWorkspaceImport} style={btnStyle}>Importar workspace</button>
          <input ref={workspaceInputRef} type="file" accept="application/json" onChange={importWorkspaceFromFile} style={{ display: 'none' }} />
        </div>

        <div style={dividerStyle} />

        {/* Layout */}
        <div style={btnGroupStyle}>
          <button onClick={applyAutoLayout} style={{ ...btnStyle, background: theme.isDark ? '#2d2763' : '#ede9ff', borderColor: theme.accent, color: theme.isDark ? '#c5bff7' : '#5c5a9e', fontWeight: 600 }}>
            Layout automático
          </button>
          <button onClick={saveLayout} style={btnStyle}>Salvar layout</button>
          <button onClick={restoreLayout} style={btnStyle}>Restaurar layout</button>
          <button onClick={resetLayout} style={btnStyle}>Reset layout</button>
        </div>

        <div style={dividerStyle} />

        {/* Exportar */}
        <div style={btnGroupStyle}>
          <button onClick={exportToPng} style={btnStyle}>PNG</button>
          <button onClick={exportToSvg} style={btnStyle}>SVG</button>
          <button onClick={exportWorkspace} style={btnStyle}>Exportar workspace</button>
        </div>

        <div style={dividerStyle} />

        {/* View */}
        <div style={btnGroupStyle}>
          <button
            onClick={toggleDark}
            style={{ ...btnStyle, background: theme.isDark ? '#e6edf3' : '#0d1117', color: theme.isDark ? '#0d1117' : '#e6edf3', borderColor: theme.border }}
          >
            {theme.isDark ? '☀ Claro' : '☾ Escuro'}
          </button>
        </div>

        <div style={dividerStyle} />

        <button onClick={clearAll} style={{ ...btnStyle, color: '#c0392b', borderColor: '#e8b4b8' }}>
          Limpar tudo
        </button>

        <span style={{ fontSize: 12, color: theme.textMuted, marginLeft: 'auto' }}>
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
        resultCount={filteredGraph.nodes.filter((n) => n.type === 'pipeline').length}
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
            edgeTypes={edgeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={handleConnect}
            onEdgesDelete={handleEdgesDelete}
            onNodeClick={handleNodeClick}
            onNodeDragStop={handleNodeDragStop}
            onPaneClick={() => setSelectedNodeId(null)}
            fitView
            fitViewOptions={{ padding: 0.2 }}
          >
            <Background color={theme.isDark ? '#333' : '#aaa'} gap={16} />
            <Controls />
            <MiniMap
              nodeColor={() => theme.accent}
              maskColor={theme.isDark ? 'rgba(0,0,0,0.6)' : 'rgba(240,240,245,0.7)'}
              style={{ background: theme.surfaceBg, border: `1px solid ${theme.border}` }}
            />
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

const App: React.FC = () => (
  <ThemeProvider>
    <AppInner />
  </ThemeProvider>
);

export default App;
