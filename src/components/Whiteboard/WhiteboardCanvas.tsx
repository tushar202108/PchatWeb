import React, { useEffect, useRef } from "react";

import {
  Canvas,
  PencilBrush,
} from "fabric";

import type { WhiteboardTool } from "../../types/whiteboard.types";
// import type { IMessage } from "@stomp/stompjs";
import "./whiteboard.css";

interface WhiteboardCanvasProps {
  pageId: string;
  initialData: any | null;
  active: boolean;
  tool: WhiteboardTool;
  color: string;
  strokeWidth: number;
  onReady: (canvas: Canvas) => void;
  onDispose: () => void;
}

const WhiteboardCanvas: React.FC<WhiteboardCanvasProps> = ({
  pageId,
  initialData,
  active,
  tool,
  color,
  strokeWidth,
  onReady,
  onDispose,
}) => {
  const elementRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<Canvas | null>(null);

  const onReadyRef = useRef(onReady);
  const onDisposeRef = useRef(onDispose);

  useEffect(() => {
    onReadyRef.current = onReady;
    onDisposeRef.current = onDispose;
  }, [onReady, onDispose]);

  // Create one independent Fabric canvas for this page.
  useEffect(() => {
    if (!elementRef.current) return;

    let cancelled = false;

    const initializeCanvas = async () => {
      const instance = new Canvas(elementRef.current!, {
        width: 1400,
        height: 1050,
        backgroundColor: "#ffffff",
        preserveObjectStacking: true,
        selection: false,
      });

      // instance.freeDrawingBrush = new PencilBrush(instance);
      // instance.freeDrawingBrush.color = color;
      // instance.freeDrawingBrush.width = strokeWidth;
      const brush = new PencilBrush(instance);

      brush.color = color;
      brush.width = strokeWidth;

      // Ignore very small movements between consecutive pointer points.
      // This reduces the serialized size of freehand paths.
      (brush as any).decimate = 3;

      instance.freeDrawingBrush = brush;

      fabricRef.current = instance;

      try {
        if (initialData) {
          await instance.loadFromJSON(initialData);
          instance.requestRenderAll();
        }
      } catch (error) {
        console.error(`Failed to load ${pageId}:`, error);
      }

      if (cancelled) {
        void instance.dispose();
        return;
      }

      onReadyRef.current(instance);
    };

    void initializeCanvas();

    return () => {
      cancelled = true;

      const instance = fabricRef.current;
      fabricRef.current = null;

      if (instance) {
        onDisposeRef.current();
        void instance.dispose();
      }
    };
    // Canvas is initialized once for this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId]);

  // Apply active page and toolbar settings.
  useEffect(() => {
    const instance = fabricRef.current;
    if (!instance) return;

    instance.isDrawingMode =
      active && (tool === "pen" || tool === "eraser");

    if (instance.freeDrawingBrush) {
      instance.freeDrawingBrush.color =
        tool === "eraser" ? "#ffffff" : color;

      instance.freeDrawingBrush.width =
        tool === "eraser"
          ? Math.max(strokeWidth * 4, 20)
          : strokeWidth;
    }

    instance.selection = active && tool === "select";
    instance.skipTargetFind = !active;

    instance.forEachObject((object) => {
      object.selectable = active && tool === "select";
      object.evented = active && tool === "select";
    });

    if (!active) {
      instance.discardActiveObject();
    }

    instance.requestRenderAll();
  }, [active, tool, color, strokeWidth]);

  return (
    <div className="whiteboard-canvas-viewport">
      <div className="whiteboard-canvas-inner">
        <canvas ref={elementRef} />
      </div>
    </div>
  );
};

export default WhiteboardCanvas;