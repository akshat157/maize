interface Maze {
  rows: number;
  cols: number;
  entry: Cell;
  exit: Cell;
  grid: Cell[][];
  difficulty?: number;
  solutionPath?: Cell[];
  metadata?: Record<string, any>; // flexible extension
}

export interface Point {
  x: number;
  y: number;
}

export interface Node {
  id: string;
  row: number;
  col: number;
  pos: Point; // grid coords
}

export interface Edge {
  from: string; // Node.id
  to: string; // Node.id
}

export interface PathNode {
  id: string; // unique identifier `p${number}`
  row: number; // grid row
  col: number; // grid col
  pos: Point; // screen coords
  visited?: boolean;
  highlighted?: boolean;
}

export interface PathEdge {
  from: string; // PathNode.id
  to: string; // PathNode.id
}

export interface MazeGraph {
  rows: number;
  cols: number;
  nodes: Node[];
  edges: Edge[];
  pathNodes: PathNode[];
  pathEdges?: PathEdge[]; // edges between pathNodes
  start?: string; // Node.id of maze entry
  end?: string; // Node.id of maze exit
}

export interface MazeStyle {
  nodeRadius: number;
  edgeWidth: number;
  gap: number;
  padding: number; // optional padding around the maze
}

export interface MazeLayout {
  svgWidth: number;
  svgHeight: number;
  viewBox: string; // optional SVG viewBox attribute
  positions: Record<string, Point>; // Node.id -> screen coords
}

export function computeMazeLayout(
  graph: MazeGraph,
  style: MazeStyle
): MazeLayout {
  const positions: Record<string, Point> = {};

  for (const node of graph.nodes) {
    positions[node.id] = {
      x: node.col * style.gap,
      y: node.row * style.gap,
    };
  }

  const mazeWidth = (graph.cols - 1) * style.gap + 2 * style.nodeRadius;
  const mazeHeight = (graph.rows - 1) * style.gap + 2 * style.nodeRadius;

  const svgPadding = Math.max(style.nodeRadius, style.padding); // or any value you want (≥ nodeRadius usually)

  // Total canvas size
  const totalWidth = mazeWidth + svgPadding * 2;
  const totalHeight = mazeHeight + svgPadding * 2;

  const svgWidth = (graph.cols - 1) * style.gap;
  const svgHeight = (graph.rows - 1) * style.gap;

  // ViewBox to center the maze with padding
  const viewBox = `-${svgPadding + style.nodeRadius} -${
    svgPadding + style.nodeRadius
  } ${totalWidth} ${totalHeight}`;

  return {
    svgWidth,
    svgHeight,
    viewBox,
    positions,
  };
}
