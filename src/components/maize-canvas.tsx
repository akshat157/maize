"use client";

import { useEffect, useRef, useState } from "react";
import {
  computeMazeLayout,
  Edge,
  MazeGraph,
  MazeStyle,
  Node,
  PathNode,
  Point,
} from "../lib/interfaces/maze";
import generateMaze, { getEdgeBetween } from "@/lib/maze-generator";

function initMazeGraph(rows: number, cols: number, gap: number): MazeGraph {
  // build maze nodes
  const mazeNodes: Node[] = [];
  for (let i = 0; i < rows * cols; i++) {
    const r = i % cols;
    mazeNodes[i] = {
      id: i.toString(),
      row: Math.floor(i / cols),
      col: r,
      pos: { x: r * gap, y: Math.floor(i / cols) * gap },
    };
  }

  const mazeEdges: Edge[] = [];
  // horizontal walls
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols - 1; x++) {
      mazeEdges.push({
        from: (y * cols + x).toString(),
        to: (y * cols + x + 1).toString(),
      });
    }
  }
  // vertical walls
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < cols; x++) {
      mazeEdges.push({
        from: (y * cols + x).toString(),
        to: ((y + 1) * cols + x).toString(),
      });
    }
  }

  const pathNodes: PathNode[] = [];

  for (let i = 0; i < (cols - 1) * (rows - 1); i++) {
    const r = i % (cols - 1);
    pathNodes[i] = {
      id: i.toString(),
      row: Math.floor(i / (cols - 1)),
      col: r,
      pos: {
        x: r * gap + gap / 2,
        y: Math.floor(i / (rows - 1)) * gap + gap / 2,
      },
    };
  }

  const startNode = 0;
  const endNode = (rows - 1) * (cols - 1) - 1;

  const mazeGraph: MazeGraph = {
    rows: rows,
    cols: cols,
    nodes: mazeNodes,
    edges: mazeEdges,
    pathNodes: pathNodes,
    start: startNode.toString(),
    end: endNode.toString(),
  };

  return mazeGraph;
}

export default function MaizeCanvas() {
  const mazeRows = 10;
  const mazeCols = 10;

  const gap = 56;
  const padding = 5;
  const nodeRadius = 12;
  const edgeWidth = 8;
  // dragging state
  const [dragging, setDragging] = useState(false);
  const [previewPoint, setPreviewPoint] = useState<Point | null>(null);
  const [maze, setMaze] = useState<MazeGraph | null>(null);
  // path as a sequence of node ids (not Points)
  const [slnPathNodes, setSlnPathNodes] = useState<string[]>([]);

  const mazeStyle: MazeStyle = {
    nodeRadius,
    edgeWidth,
    gap,
    padding,
  };

  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const mazeGraph = initMazeGraph(mazeRows, mazeCols, gap);
    setMaze(generateMaze(mazeGraph));
  }, []);

  useEffect(() => {
    if (maze) {
      setSlnPathNodes([maze.start ?? "0"]);
    }
  }, [maze]);

  useEffect(() => {
    if (slnPathNodes.includes(maze?.end || "")) {
      alert("Maze completed!");
    }
  }, [slnPathNodes, maze]);

  if (!maze) return <div>Loading...</div>;
  const mazeLayout = computeMazeLayout(maze, mazeStyle);

  function getSvgCoords(e: React.MouseEvent) {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;

    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };

    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }

  const pathNodeMap: Record<string, Node> = {};

  maze.pathNodes.forEach((n) => {
    pathNodeMap[n.id] = n;
  });

  function getNodeAtPosition(
    point: Point,
    maze: MazeGraph,
    threshold = 24,
  ): PathNode | null {
    for (const n of maze.pathNodes) {
      const dx = n.pos.x - point.x;
      const dy = n.pos.y - point.y;
      if (Math.hypot(dx, dy) < threshold) return n;
    }
    return null;
  }

  function handleMouseDown(e: React.MouseEvent, maze: MazeGraph) {
    const lastId = slnPathNodes[slnPathNodes.length - 1];
    const last = maze.pathNodes.find((n) => n.id === lastId);
    if (!last) return;

    const p = getSvgCoords(e);
    const snapNode = getNodeAtPosition(p, maze);

    if (snapNode?.id === last.id) {
      setDragging(true);
      setPreviewPoint(p);
    }
  }

  function handleMouseMove(e: React.MouseEvent, maze: MazeGraph) {
    if (!dragging) return;

    const p = getSvgCoords(e); // ← SVG coords
    setPreviewPoint(p); // draw preview line in SVG space

    const snapNode = getNodeAtPosition(p, maze, /* threshold */ 24);
    if (!snapNode) return;

    const lastId = slnPathNodes[slnPathNodes.length - 1];
    const last = maze.pathNodes.find((n) => n.id === lastId);
    if (!last) return;

    // Prefer grid-adjacency over pixel distances (no floating-point fuss)
    const isNeighbor =
      Math.abs(snapNode.row - last.row) + Math.abs(snapNode.col - last.col) ===
      1;

    if (!isNeighbor) return;

    // OPTIONAL: only allow movement if the wall between cells is removed
    const wall = getEdgeBetween(last, snapNode, maze);
    if (wall) return; // still a wall there

    const prevId = slnPathNodes[slnPathNodes.length - 2]; // one step back
    if (snapNode.id === prevId) {
      // backtrack
      setSlnPathNodes((pth) => pth.slice(0, -1));
    } else {
      // forward
      setSlnPathNodes((pth) => [...pth, snapNode.id]);
    }
  }

  function handleMouseUp(e: React.MouseEvent, maze: MazeGraph) {
    if (!dragging) return;
    setDragging(false);

    // Clear the preview line after release
    setPreviewPoint(null);

    // Optional: snap preview to nearest node if mouse released near one
    const p = getSvgCoords(e);
    const snapNode = getNodeAtPosition(p, maze);

    if (snapNode) {
      const lastId = slnPathNodes[slnPathNodes.length - 1];
      const last = maze.pathNodes.find((n) => n.id === lastId);
      if (!last) return;
      const wall = getEdgeBetween(last, snapNode, maze);
      if (wall) return; // still a wall there

      const isNeighbor =
        Math.abs(snapNode.row - last.row) +
          Math.abs(snapNode.col - last.col) ===
        1;

      if (isNeighbor && snapNode.id !== lastId) {
        setSlnPathNodes((path) => [...path, snapNode.id]);
      }
    }
  }

  return (
    <div className="p-2">
      <svg
        ref={svgRef}
        width={mazeLayout.svgWidth * 2}
        height={mazeLayout.svgHeight * 2}
        viewBox={mazeLayout.viewBox}
        onMouseDown={(e) => handleMouseDown(e, maze)}
        onMouseMove={(e) => handleMouseMove(e, maze)}
        onMouseUp={(e) => handleMouseUp(e, maze)}
        className="bg-neutral-800 items-center"
      >
        {/* Maze edges */}
        {maze.edges.map((edge, i) => {
          const A = mazeLayout.positions[edge.from],
            B = mazeLayout.positions[edge.to];
          return (
            <line
              key={i}
              x1={A.x}
              y1={A.y}
              x2={B.x}
              y2={B.y}
              stroke="#ef959d"
              strokeWidth={edgeWidth}
              strokeLinecap="round"
            />
          );
        })}

        {/* Maze nodes */}
        {maze.nodes.map((node) => (
          <circle
            key={node.id}
            cx={node.pos.x}
            cy={node.pos.y}
            r={mazeStyle.nodeRadius}
            fill="#ef959d"
          />
        ))}

        {/* Committed path */}
        {slnPathNodes.length > 1 && (
          <polyline
            points={slnPathNodes
              .map(
                (id) =>
                  `${maze.pathNodes[parseInt(id)].pos.x},${
                    maze.pathNodes[parseInt(id)].pos.y
                  }`,
              )
              .join(" ")}
            fill="none"
            stroke="#b8d8ba"
            strokeWidth={edgeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* All path nodes */}
        {maze.pathNodes.map(
          (n) =>
            (n.id === maze.start ||
              n.id === maze.end ||
              slnPathNodes.includes(n.id)) && (
              <circle
                key={n.id}
                cx={n.pos.x}
                cy={n.pos.y}
                r={nodeRadius}
                fill={
                  n.id === maze.start
                    ? "#4caf50"
                    : n.id === maze.end
                      ? "#2196f3"
                      : "#b8d8ba"
                }
                className="cursor-pointer transition-colors"
              />
            ),
        )}

        {/* Preview line while dragging */}
        {dragging && previewPoint && (
          <line
            x1={pathNodeMap[slnPathNodes[slnPathNodes.length - 1]].pos.x}
            y1={pathNodeMap[slnPathNodes[slnPathNodes.length - 1]].pos.y}
            x2={previewPoint.x}
            y2={previewPoint.y}
            stroke="#a5d6a7"
            strokeWidth={edgeWidth}
            strokeLinecap="round"
          />
        )}
      </svg>
    </div>
  );
}
