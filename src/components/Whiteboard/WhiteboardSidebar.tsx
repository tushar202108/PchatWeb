
import React from "react";
import { Card, Empty, Tag } from "antd";
import { Layers3, Users, Info } from "lucide-react";
import"./whiteboard.css";
interface Props {
  objectCount: number;
}

const WhiteboardSidebar: React.FC<Props> = ({ objectCount }) => {
  return (
    <aside className="whiteboard-sidebar">
      <div className="whiteboard-sidebar-section">
        <div className="whiteboard-sidebar-heading">
          <Layers3 size={17} />
          <span>Board layers</span>
          <Tag>{objectCount}</Tag>
        </div>

        {objectCount === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="No objects yet"
          />
        ) : (
          <div className="whiteboard-layer-info">
            {objectCount} objects on this board
          </div>
        )}
      </div>

      <div className="whiteboard-sidebar-section">
        <div className="whiteboard-sidebar-heading">
          <Users size={17} />
          <span>Collaborators</span>
        </div>

        <Card size="small" className="whiteboard-info-card">
          <div className="whiteboard-sidebar-muted">
            Collaboration will be available after WebSocket integration.
          </div>
        </Card>
      </div>

      <div className="whiteboard-sidebar-section">
        <div className="whiteboard-sidebar-heading">
          <Info size={17} />
          <span>Board information</span>
        </div>

        <div className="whiteboard-sidebar-muted">
          Select an object on the canvas to edit or move it.
        </div>
      </div>
    </aside>
  );
};

export default WhiteboardSidebar;
