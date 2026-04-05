interface Cell {
  row: number;
  col: number;
  walls: {
    north: boolean;
    south: boolean;
    east: boolean;
    west: boolean;
  };
  visited?: boolean;
  metadata?: Record<string, any>;
}
