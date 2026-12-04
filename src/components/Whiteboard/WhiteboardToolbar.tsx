
import React from "react";
import {
  Button,
  Divider,
  Tooltip,
  Slider,
} from "antd";
import {
  MousePointer2,
  Pencil,
  Eraser,
  StickyNote,
  Type,
  Square,
  Circle,
  Minus,
  ArrowUpRight,
  Undo2,
  Redo2,
  Trash2,
} from "lucide-react";

import type {
  WhiteboardTool,
  WhiteboardShape,
} from "../../types/whiteboard.types";
import"./whiteboard.css";
interface Props {
  tool: WhiteboardTool;
  setTool: (tool: WhiteboardTool) => void;
  color: string;
  setColor: (color: string) => void;
  strokeWidth: number;
  setStrokeWidth: (width: number) => void;
  onShape: (shape: WhiteboardShape) => void;
  onText: () => void;
  onSticky: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDelete: () => void;
}

const colors = [
  "#111827",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#0ea5e9",
  "#6366f1",
  "#a855f7",
  "#ec4899",
];

const WhiteboardToolbar: React.FC<Props> = ({
  tool,
  setTool,
  color,
  setColor,
  strokeWidth,
  setStrokeWidth,
  onShape,
  onText,
  onSticky,
  onUndo,
  onRedo,
  onDelete,
}) => {
  const toolButton = (
    key: WhiteboardTool,
    icon: React.ReactNode,
    label: string
  ) => (
    <Tooltip title={label} placement="right">
      <Button
        type={tool === key ? "primary" : "text"}
        className="whiteboard-tool-button"
        icon={icon}
        onClick={() => setTool(key)}
      />
    </Tooltip>
  );

  return (
    <aside className="whiteboard-toolbar">
      {toolButton("select", <MousePointer2 size={19} />, "Select")}
      {toolButton("pen", <Pencil size={19} />, "Pen")}
      {toolButton("eraser", <Eraser size={19} />, "Eraser")}

      <Divider />

      <Tooltip title="Sticky note" placement="right">
        <Button
          type="text"
          className="whiteboard-tool-button"
          icon={<StickyNote size={19} />}
          onClick={onSticky}
        />
      </Tooltip>

      <Tooltip title="Add text" placement="right">
        <Button
          type="text"
          className="whiteboard-tool-button"
          icon={<Type size={19} />}
          onClick={onText}
        />
      </Tooltip>

      <Divider />

      <Tooltip title="Rectangle" placement="right">
        <Button
          type="text"
          className="whiteboard-tool-button"
          icon={<Square size={19} />}
          onClick={() => onShape("rectangle")}
        />
      </Tooltip>

      <Tooltip title="Circle" placement="right">
        <Button
          type="text"
          className="whiteboard-tool-button"
          icon={<Circle size={19} />}
          onClick={() => onShape("circle")}
        />
      </Tooltip>

      <Tooltip title="Line" placement="right">
        <Button
          type="text"
          className="whiteboard-tool-button"
          icon={<Minus size={19} />}
          onClick={() => onShape("line")}
        />
      </Tooltip>

      <Tooltip title="Arrow" placement="right">
        <Button
          type="text"
          className="whiteboard-tool-button"
          icon={<ArrowUpRight size={19} />}
          onClick={() => onShape("arrow")}
        />
      </Tooltip>

      <Divider />

      <div className="whiteboard-color-list">
        {colors.map((item) => (
          <button
            key={item}
            type="button"
            title={item}
            className={`whiteboard-color ${color === item ? "active" : ""}`}
            style={{ backgroundColor: item }}
            onClick={() => setColor(item)}
          />
        ))}
      </div>

      <Divider />

      <Tooltip title="Stroke width" placement="right">
        <div className="whiteboard-stroke-control">
          <Slider
            vertical
            min={1}
            max={20}
            value={strokeWidth}
            onChange={setStrokeWidth}
            tooltip={{ formatter: (value) => `${value}px` }}
            styles={{ track: { background: "var(--primary)" } }}
          />
        </div>
      </Tooltip>

      <Divider />

      <Tooltip title="Undo" placement="right">
        <Button
          type="text"
          className="whiteboard-tool-button"
          icon={<Undo2 size={19} />}
          onClick={onUndo}
        />
      </Tooltip>

      <Tooltip title="Redo" placement="right">
        <Button
          type="text"
          className="whiteboard-tool-button"
          icon={<Redo2 size={19} />}
          onClick={onRedo}
        />
      </Tooltip>

      <Tooltip title="Delete selected object" placement="right">
        <Button
          danger
          type="text"
          className="whiteboard-tool-button"
          icon={<Trash2 size={19} />}
          onClick={onDelete}
        />
      </Tooltip>
    </aside>
  );
};

export default WhiteboardToolbar;
