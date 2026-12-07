
import type { Canvas } from "fabric";

export type WhiteboardTool =
  | "select"
  | "pen"
  | "eraser";

export type WhiteboardShape =
  | "rectangle"
  | "circle"
  | "line"
  | "arrow";

export interface WhiteboardCanvasProps {
  tool: WhiteboardTool;
  color: string;
  strokeWidth: number;
  onReady: (canvas: Canvas) => void;
}

export interface WhiteboardMember {
  id: string;
  name: string;
  avatar?: string;
}
export interface WhiteboardActivity {
  activityType: string;
  boardId: string;
  groupId: string;
  pageId: string;
  canvas: any;
  timestamp?: string;
}