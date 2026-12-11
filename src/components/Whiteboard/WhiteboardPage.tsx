import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Button, Input, message, Tooltip } from "antd";
import {
  ArrowLeft,
  Download,
  FileImage,
  FileText,
  Save,
  ZoomIn,
  ZoomOut,
  Maximize,
  Plus,
  Trash2,
} from "lucide-react";

import {
  Canvas,
  Rect,
  Circle,
  Line,
  Triangle,
  IText, util,
} from "fabric";
import { useParams, useLocation } from "react-router-dom";
import { jsPDF } from "jspdf";
import { useNavigate } from "react-router-dom";
import { useWebSocket } from "../../context/WebSocketContext";
import WhiteboardCanvas from "./WhiteboardCanvas";
import WhiteboardToolbar from "./WhiteboardToolbar";
import WhiteboardSidebar from "./WhiteboardSidebar";
import type {
  WhiteboardTool,
  WhiteboardShape,
  WhiteboardActivity,
} from "../../types/whiteboard.types";
import "./whiteboard.css";
import { useAuth } from "../../context/authContext";
import { createPage, ensureObjectId, type BoardPage } from "./compressHelper";

// const STORAGE_KEY = "pchat_whiteboard_default";



const WhiteboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { boardId } = useParams<{ boardId: string }>();
  const location = useLocation();
  const workspaceRef = useRef<HTMLElement | null>(null);
  // const groupId = location.state?.groupId;
  const groupName = location.state?.groupName;
  const STORAGE_KEY = boardId
    ? `pchat_whiteboard_${boardId}`
    : null;
  const [boardTitle, setBoardTitle] = useState(
    groupName ? `${groupName} Whiteboard` : "Untitled Board"
  );
  const { user } = useAuth();
  const userId = user?.id;
  const [editingTitle, setEditingTitle] = useState(false);
  const { connected, publish, subscribe } = useWebSocket();
  const [tool, setTool] = useState<WhiteboardTool>("select");
  const [color, setColor] = useState("#111827");
  const [strokeWidth, setStrokeWidth] = useState(3);
  // const sendVersionRef = useRef<Map<string, number>>(new Map());
  const [pages, setPages] = useState<BoardPage[]>(() => {
    if (!boardId) return [createPage(1)];

    try {
      const raw = localStorage.getItem(
        `pchat_whiteboard_${boardId}`
      );

      if (raw) {
        const saved = JSON.parse(raw);

        if (Array.isArray(saved.pages) && saved.pages.length) {
          return saved.pages.map((page: BoardPage, index: number) => ({
            ...page,
            id: `page-${index + 1}`,
            canvas: page.canvas ?? null,
          }));
        }

        if (saved.canvas) {
          return [{
            id: "page-1",
            title: "Page 1",
            canvas: saved.canvas,
          }];
        }
      }
    } catch (error) {
      console.error("Failed to read saved whiteboard:", error);
    }

    return [createPage(1)];
  });
  const groupId =
    location.state?.groupId ??
    (() => {
      if (!STORAGE_KEY) return undefined;

      try {
        const saved = JSON.parse(
          localStorage.getItem(STORAGE_KEY) || "{}"
        );

        return saved.groupId;
      } catch {
        return undefined;
      }
    })();

  const [activePageId, setActivePageId] = useState("");
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [objectCount, setObjectCount] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [saveStatus, setSaveStatus] = useState("Saved locally");

  const canvasRefs = useRef<Map<string, Canvas>>(new Map());
  const pageRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const pagesRef = useRef(pages);
  const activePageIdRef = useRef(activePageId);
  const applyingRemoteUpdateRef = useRef<Set<string>>(new Set());

  const pendingRemoteUpdatesRef = useRef<
    Map<string, WhiteboardActivity[]>
  >(new Map());
  const historyRef = useRef<Map<string, string[]>>(new Map());
  const historyIndexRef = useRef<Map<string, number>>(new Map());

  const restoringRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const connectedRef = useRef(connected);
  const publishRef = useRef(publish);

  useEffect(() => {
    connectedRef.current = connected;
    publishRef.current = publish;
  }, [connected, publish]);

  useEffect(() => {
    pagesRef.current = pages;
  }, [pages]);

  useEffect(() => {
    activePageIdRef.current = activePageId;
  }, [activePageId]);

  useEffect(() => {
    if (!activePageId && pages.length) {
      setActivePageId(pages[0].id);
    }
  }, [activePageId, pages]);

  useEffect(() => {
    const activeCanvas = canvasRefs.current.get(activePageId) ?? null;

    setCanvas(activeCanvas);

    if (activeCanvas) {
      setObjectCount(activeCanvas.getObjects().length);
      setZoom(Math.round(activeCanvas.getZoom() * 100));
    } else {
      setObjectCount(0);
    }
  }, [activePageId, pages]);

  const saveLocally = useCallback(() => {
    if (!STORAGE_KEY) {
      setSaveStatus("Board ID missing");
      return;
    }

    try {
      const savedPages = pagesRef.current.map((page) => {
        const instance = canvasRefs.current.get(page.id);

        return {
          id: page.id,
          title: page.title,
          canvas: instance
            ? instance.toJSON()
            : page.canvas,
        };
      });

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          boardId,
          groupId,
          title: boardTitle,
          pages: savedPages,
          updatedAt: new Date().toISOString(),
        })
      );

      setSaveStatus("Saved locally");
    } catch (error) {
      console.error("Whiteboard save failed:", error);
      setSaveStatus("Save failed");
      message.error("Unable to save whiteboard");
    }
  }, [STORAGE_KEY, boardId, groupId, boardTitle]);

  const scheduleSave = useCallback(() => {
    setSaveStatus("Saving...");

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      saveLocally();
    }, 500);
  }, [saveLocally]);

  const saveSnapshot = useCallback((pageId: string, instance: Canvas) => {
    if (restoringRef.current) return;

    const snapshot = JSON.stringify(instance.toJSON());

    const history = historyRef.current.get(pageId) ?? [];
    const currentIndex = historyIndexRef.current.get(pageId) ?? -1;

    const nextHistory = history.slice(0, currentIndex + 1);

    if (nextHistory[nextHistory.length - 1] === snapshot) return;

    nextHistory.push(snapshot);

    const limitedHistory = nextHistory.slice(-50);

    historyRef.current.set(pageId, limitedHistory);
    historyIndexRef.current.set(pageId, limitedHistory.length - 1);
  }, []);

  const applyRemoteCanvasUpdate = useCallback(
    async (payload: WhiteboardActivity) => {
      if (payload.boardId !== boardId) return;

      if (!payload.pageId) return;

      const targetCanvas = canvasRefs.current.get(payload.pageId);

      // Queue updates until the corresponding Fabric canvas is ready.
      if (!targetCanvas) {
        const pending =
          pendingRemoteUpdatesRef.current.get(payload.pageId) ?? [];

        pending.push(payload);

        pendingRemoteUpdatesRef.current.set(
          payload.pageId,
          pending,
        );

        console.log("Queued remote whiteboard update:", payload.pageId);
        return;
      }

      try {
        applyingRemoteUpdateRef.current.add(payload.pageId);

        // Support older clients that still send the entire canvas.
        if (payload.activityType === "CANVAS_UPDATED") {
          if (!payload.canvas) return;

          await targetCanvas.loadFromJSON(payload.canvas);
        }

        // Add a new object or replace an existing object.
        else if (payload.activityType === "OBJECT_UPSERT") {
          if (!payload.object || !payload.objectId) return;

          const existingObject = targetCanvas
            .getObjects()
            .find(
              (item: any) =>
                item.whiteboardObjectId === payload.objectId,
            );

          if (existingObject) {
            targetCanvas.remove(existingObject);
          }

          const enlivenedObjects = await util.enlivenObjects([
            payload.object,
          ]);

          const remoteObject = enlivenedObjects[0] as any;

          if (!remoteObject) return;

          remoteObject.whiteboardObjectId = payload.objectId;

          targetCanvas.add(remoteObject);
        }

        // Remove an object by its stable ID.
        else if (payload.activityType === "OBJECT_REMOVED") {
          if (!payload.objectId) return;

          const existingObject = targetCanvas
            .getObjects()
            .find(
              (item: any) =>
                item.whiteboardObjectId === payload.objectId,
            );

          if (existingObject) {
            targetCanvas.remove(existingObject);
          }
        } else {
          return;
        }

        targetCanvas.requestRenderAll();

        saveSnapshot(payload.pageId, targetCanvas);
        scheduleSave();

        if (activePageIdRef.current === payload.pageId) {
          setObjectCount(targetCanvas.getObjects().length);
          setCanvas(targetCanvas);
        }

        console.log("Remote whiteboard update rendered:", {
          boardId: payload.boardId,
          pageId: payload.pageId,
          activityType: payload.activityType,
          objectCount: targetCanvas.getObjects().length,
        });
      } catch (error) {
        console.error("Failed to apply remote whiteboard update:", error);
      } finally {
        applyingRemoteUpdateRef.current.delete(payload.pageId);
      }
    },
    [boardId, saveSnapshot, scheduleSave],
  );

  useEffect(() => {
    if (!connected || !boardId) return;

    console.log("Subscribing to group whiteboard updates:", boardId);

    const unsubscribe = subscribe(
      "/user/queue/group_whiteBoard",
      (frame) => {
        try {
          const payload = JSON.parse(frame.body) as WhiteboardActivity;

          if (payload.boardId !== boardId) return;
          if (String(payload.userId) === String(userId)) {
  console.log("Ignoring own whiteboard activity:", payload.objectId);
  return;
}

          console.log("Received whiteboard activity:", payload);

          void applyRemoteCanvasUpdate(payload);
        } catch (error) {
          console.error(
            "Failed to parse whiteboard WebSocket message:",
            error,
          );
        }
      },
    );

    return unsubscribe;
  }, [connected, boardId, subscribe, applyRemoteCanvasUpdate]);
  // Listen for whiteboard updates from other group members.
  // useEffect(() => {
  //   if (!connected || !boardId) return;

  //   console.log("Subscribing to group whiteboard updates:", {
  //     boardId,
  //     groupId,
  //   });

  //   const unsubscribe = subscribe(
  //     "/user/queue/group_whiteBoard",
  //     (stompMessage) => {
  //       try {
  //         const activity: WhiteboardActivity = JSON.parse(
  //           stompMessage.body
  //         );

  //         console.log("Received whiteboard activity:", {
  //           activityType: activity.activityType,
  //           receivedBoardId: activity.boardId,
  //           currentBoardId: boardId,
  //           receivedGroupId: activity.groupId,
  //           currentGroupId: groupId,
  //           pageId: activity.pageId,
  //         });

  //         if (activity.activityType !== "CANVAS_UPDATED") return;

  //         void applyRemoteCanvasUpdate(activity);
  //       } catch (error) {
  //         console.error(
  //           "Failed to parse whiteboard activity:",
  //           error
  //         );
  //       }
  //     }
  //   );

  //   return () => {
  //     unsubscribe?.();
  //   };
  // }, [
  //   connected,
  //   boardId,
  //   groupId,
  //   subscribe,
  //   applyRemoteCanvasUpdate,
  // ]);
  const sendWhiteboardActivity = useCallback(
    (
      pageId: string,
      activityType: "OBJECT_UPSERT" | "OBJECT_REMOVED",
      object: any,
    ) => {
      if (!connectedRef.current || !boardId || !groupId || !userId) {
        console.warn("Whiteboard WebSocket not ready", {
          connected: connectedRef.current,
          boardId,
          groupId,
          userId,
        });
        return;
      }

      const objectId = ensureObjectId(object);

      const payload: WhiteboardActivity =
        activityType === "OBJECT_UPSERT"
          ? {
            activityType,
            boardId,
            groupId,
            pageId,
            userId: String(userId),
            objectId,
            object: object.toObject(["whiteboardObjectId"]),
            timestamp: new Date().toISOString(),
          }
          : {
            activityType,
            boardId,
            groupId,
            pageId,
            userId: String(userId),
            objectId,
            timestamp: new Date().toISOString(),
          };

      const payloadSize = new Blob([
        JSON.stringify(payload),
      ]).size;

      console.log(
        `Whiteboard ${activityType}: ${(payloadSize / 1024).toFixed(2)} KB`,
        payload,
      );

      publishRef.current(
        "/app/queue/groupWhiteBoard_activity",
        payload,
      );
    },
    [boardId, groupId, userId],
  );
  const handleCanvasReady = useCallback(
    (pageId: string, instance: Canvas) => {
      canvasRefs.current.set(pageId, instance);

      if (activePageIdRef.current === pageId) {
        setCanvas(instance);
        setObjectCount(instance.getObjects().length);
      }

      const initialSnapshot = JSON.stringify(
        instance.toJSON(),
      );

      historyRef.current.set(pageId, [initialSnapshot]);
      historyIndexRef.current.set(pageId, 0);

      const handleLocalChange = (
        event: any,
        activityType: "OBJECT_UPSERT" | "OBJECT_REMOVED",
      ) => {
        if (
          applyingRemoteUpdateRef.current.has(pageId) ||
          restoringRef.current
        ) {
          return;
        }

        const object = event?.target;

        if (!object) return;

        ensureObjectId(object);

        if (activePageIdRef.current === pageId) {
          setObjectCount(instance.getObjects().length);
        }

        saveSnapshot(pageId, instance);
        scheduleSave();

        sendWhiteboardActivity(
          pageId,
          activityType,
          object,
        );
      };

      const handleObjectAdded = (event: any) => {
        handleLocalChange(event, "OBJECT_UPSERT");
      };

      const handleObjectModified = (event: any) => {
        handleLocalChange(event, "OBJECT_UPSERT");
      };

      const handleObjectRemoved = (event: any) => {
        handleLocalChange(event, "OBJECT_REMOVED");
      };

      instance.on("object:added", handleObjectAdded);
      instance.on("object:modified", handleObjectModified);
      instance.on("object:removed", handleObjectRemoved);

      // Process every queued update in order after the canvas is ready.
      const pending =
        pendingRemoteUpdatesRef.current.get(pageId) ?? [];

      if (pending.length) {
        pendingRemoteUpdatesRef.current.delete(pageId);

        void (async () => {
          for (const update of pending) {
            await applyRemoteCanvasUpdate(update);
          }
        })();
      }
    },
    [
      saveSnapshot,
      scheduleSave,
      sendWhiteboardActivity,
      applyRemoteCanvasUpdate,
    ],
  );

  const handleCanvasDispose = useCallback((pageId: string) => {
    canvasRefs.current.delete(pageId);
  }, []);

  // const addPage = () => {
  //   const newPage = createPage(pagesRef.current.length + 1);

  //   setPages((previous) => [...previous, newPage]);
  //   setActivePageId(newPage.id);

  //   setTimeout(() => {
  //     pageRefs.current.get(newPage.id)?.scrollIntoView({
  //       behavior: "smooth",
  //       block: "center",
  //     });
  //   }, 100);
  // };


  const addPage = () => {
    const newPage = createPage(pagesRef.current.length + 1);

    setPages((previous) => [...previous, newPage]);
    setActivePageId(newPage.id);

    requestAnimationFrame(() => {
      const workspace = workspaceRef.current;
      const targetPage = pageRefs.current.get(newPage.id);

      if (workspace && targetPage) {
        const targetTop =
          targetPage.offsetTop -
          Math.max(0, (workspace.clientHeight - targetPage.clientHeight) / 2);

        workspace.scrollTo({
          top: Math.max(0, targetTop),
          behavior: "smooth",
        });
      }
    });
  };


  const deletePage = async (pageId: string) => {
    if (pagesRef.current.length === 1) {
      message.info("You must keep at least one page");
      return;
    }

    const index = pagesRef.current.findIndex(
      (page) => page.id === pageId
    );

    const nextPages = pagesRef.current.filter(
      (page) => page.id !== pageId
    );

    const nextActivePage =
      nextPages[Math.max(0, index - 1)] ?? nextPages[0];

    const instance = canvasRefs.current.get(pageId);

    canvasRefs.current.delete(pageId);
    historyRef.current.delete(pageId);
    historyIndexRef.current.delete(pageId);

    if (instance) {
      await instance.dispose();
    }

    pagesRef.current = nextPages;

    setPages(nextPages);
    setActivePageId(nextActivePage.id);

    setTimeout(() => {
      saveLocally();
    }, 100);
  };
  const updateObjectCount = () => {
    if (canvas) {
      setObjectCount(canvas.getObjects().length);
    }
  };

  const addShape = (shape: WhiteboardShape) => {
    if (!canvas) return;

    const common = {
      left: 150,
      top: 120,
      stroke: color,
      strokeWidth,
      fill: "transparent",
      selectable: true,
    };

    let object;

    switch (shape) {
      case "rectangle":
        object = new Rect({
          ...common,
          width: 180,
          height: 110,
          rx: 4,
          ry: 4,
        });
        break;

      case "circle":
        object = new Circle({
          left: 150,
          top: 120,
          radius: 65,
          fill: "rgba(0, 0, 0, 0)",
          stroke: color || "#000000",
          strokeWidth: Math.max(strokeWidth || 1, 2),
          strokeUniform: true,
          selectable: true,
          evented: true,
          visible: true,
          objectCaching: false,
        });
        break;

      case "line":
        object = new Line([150, 120, 350, 220], {
          stroke: color,
          strokeWidth,
        });
        break;

      case "arrow":
        object = new Triangle({
          left: 330,
          top: 195,
          width: 25,
          height: 25,
          fill: color,
          angle: 135,
        });

        canvas.add(
          new Line([150, 120, 335, 205], {
            stroke: color,
            strokeWidth,
          })
        );
        break;
    }

    if (!object) return;
    canvas.add(object);
    canvas.setActiveObject(object);
    canvas.requestRenderAll();
    setTool("select");
  };

  const addText = () => {
    if (!canvas) return;

    const text = new IText("Double-click to edit text", {
      left: 150,
      top: 150,
      fontSize: 24,
      fill: color,
      fontFamily: "Arial",
      editable: true,
    });

    canvas.add(text);
    canvas.setActiveObject(text);
    canvas.requestRenderAll();
    setTool("select");
  };

  const addStickyNote = () => {
    if (!canvas) return;

    const note = new IText("Write your note here...", {
      left: 150,
      top: 150,
      width: 180,
      fontSize: 18,
      fill: "#422006",
      backgroundColor: "#fef08a",
      padding: 15,
      fontFamily: "Arial",
      editable: true,
    });

    canvas.add(note);
    canvas.setActiveObject(note);
    canvas.requestRenderAll();
    setTool("select");
  };

  const deleteSelected = () => {
    if (!canvas) return;

    const selected = canvas.getActiveObjects();

    if (!selected.length) {
      message.info("Select an object to delete");
      return;
    }

    selected.forEach((object) => canvas.remove(object));
    canvas.discardActiveObject();
    canvas.requestRenderAll();
  };

  const restoreHistory = async (index: number) => {
    if (!canvas) return;

    const pageId = activePageId;
    const history = historyRef.current.get(pageId) ?? [];
    const snapshot = history[index];

    if (!snapshot) return;

    try {
      restoringRef.current = true;

      await canvas.loadFromJSON(JSON.parse(snapshot));

      canvas.requestRenderAll();
      historyIndexRef.current.set(pageId, index);

      restoringRef.current = false;

      updateObjectCount();
      saveLocally();
    } catch (error) {
      restoringRef.current = false;
      console.error("History restore failed:", error);
    }
  };

  const undo = () => {
    const index = historyIndexRef.current.get(activePageId) ?? 0;

    if (index <= 0) return;

    void restoreHistory(index - 1);
  };

  const redo = () => {
    const history = historyRef.current.get(activePageId) ?? [];
    const index = historyIndexRef.current.get(activePageId) ?? 0;

    if (index >= history.length - 1) return;

    void restoreHistory(index + 1);
  };

  const changeZoom = (amount: number) => {
    if (!canvas) return;

    const nextZoom = Math.max(
      0.3,
      Math.min(2, canvas.getZoom() + amount)
    );

    canvas.setZoom(nextZoom);
    canvas.requestRenderAll();
    setZoom(Math.round(nextZoom * 100));
  };

  const fitCanvas = () => {
    if (!canvas) return;

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    canvas.setZoom(1);
    canvas.requestRenderAll();
    setZoom(100);
  };

  const exportPNG = () => {
    if (!canvas) return;

    const data = canvas.toDataURL({
      format: "png",
      multiplier: 2,
    });

    const link = document.createElement("a");
    link.href = data;
    link.download = `${boardTitle || "whiteboard"}-${activePageId}.png`;
    link.click();
  };

  const exportPDF = () => {
    const instances = pagesRef.current
      .map((page) => canvasRefs.current.get(page.id))
      .filter((instance): instance is Canvas => Boolean(instance));

    if (!instances.length) return;

    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "px",
      format: [1200, 850],
    });

    instances.forEach((instance, index) => {
      if (index > 0) {
        pdf.addPage([1200, 850], "landscape");
      }

      const data = instance.toDataURL({
        format: "png",
        multiplier: 2,
      });

      pdf.addImage(data, "PNG", 0, 0, 1200, 850);
    });

    pdf.save(`${boardTitle || "whiteboard"}.pdf`);
  };

  const handleSave = () => {
    saveLocally();
    message.success("All whiteboard pages saved locally");
  };

  const handleTitleSave = () => {
    setEditingTitle(false);
    saveLocally();
  };

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }

      canvasRefs.current.forEach((instance) => {
        void instance.dispose();
      });

      canvasRefs.current.clear();
    };
  }, []);
  useEffect(() => {
    if (!boardId) {
      message.error("Whiteboard ID not found for this group");
      navigate("/chat", { replace: true });
    }
  }, [boardId, navigate]);
  useEffect(() => {
    if (!STORAGE_KEY) return;

    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (raw) {
        const saved = JSON.parse(raw);

        if (saved.title) {
          setBoardTitle(saved.title);
        }
      }
    } catch (error) {
      console.error("Failed to restore whiteboard title:", error);
    }
  }, [STORAGE_KEY]);
  return (
    <div className="whiteboard-page" style={{ width: "100%" }}>
      <header className="whiteboard-header">
        <div className="whiteboard-header-left">
          <Button
            type="text"
            icon={<ArrowLeft size={19} />}
            onClick={() =>
              navigate("/chat", {
                replace: true,
                state: {
                  restoreConversation: true,
                },
              })
            }
          />
          <div className="whiteboard-title-area">
            {editingTitle ? (
              <Input
                autoFocus
                size="small"
                value={boardTitle}
                onChange={(event) => setBoardTitle(event.target.value)}
                onBlur={handleTitleSave}
                onPressEnter={handleTitleSave}
                style={{ width: 220 }}
              />
            ) : (
              <button
                type="button"
                className="whiteboard-title-button"
                onClick={() => setEditingTitle(true)}
              >
                {boardTitle}
              </button>
            )}

            <span className="whiteboard-save-status">
              {saveStatus}
            </span>
          </div>
        </div>

        <div className="whiteboard-header-actions">
          <Tooltip title="Save all pages">
            <Button icon={<Save size={17} />} onClick={handleSave}>
              Save
            </Button>
          </Tooltip>

          <Tooltip title="Export active page as PNG">
            <Button icon={<FileImage size={17} />} onClick={exportPNG} />
          </Tooltip>

          <Tooltip title="Export all pages as PDF">
            <Button icon={<FileText size={17} />} onClick={exportPDF} />
          </Tooltip>

          <Button
            type="primary"
            icon={<Download size={17} />}
            onClick={exportPDF}
          >
            Export PDF
          </Button>
        </div>
      </header>

      <main className="whiteboard-main">
        <WhiteboardToolbar
          tool={tool}
          setTool={setTool}
          color={color}
          setColor={setColor}
          strokeWidth={strokeWidth}
          setStrokeWidth={setStrokeWidth}
          onShape={addShape}
          onText={addText}
          onSticky={addStickyNote}
          onUndo={undo}
          onRedo={redo}
          onDelete={deleteSelected}
        />

        <section ref={workspaceRef} className="whiteboard-workspace whiteboard-multipage-workspace">
          <div className="whiteboard-pages">
            {pages.map((page, index) => (
              <div
                key={page.id}
                ref={(element) => {
                  if (element) {
                    pageRefs.current.set(page.id, element);
                  } else {
                    pageRefs.current.delete(page.id);
                  }
                }}
                className={`whiteboard-page-wrapper ${activePageId === page.id ? "active" : ""
                  }`}
                onMouseDown={() => setActivePageId(page.id)}
              >
                <div className="whiteboard-page-label">
                  <span>{page.title || `Page ${index + 1}`}</span>

                  <div className="whiteboard-page-actions">
                    <span>{index + 1} / {pages.length}</span>

                    <Tooltip title="Delete page">
                      <Button
                        danger
                        type="text"
                        size="small"
                        icon={<Trash2 size={15} />}
                        onClick={(event) => {
                          event.stopPropagation();
                          deletePage(page.id);
                        }}
                      />
                    </Tooltip>
                  </div>
                </div>

                <WhiteboardCanvas
                  pageId={page.id}
                  initialData={page.canvas}
                  active={activePageId === page.id}
                  tool={tool}
                  color={color}
                  strokeWidth={strokeWidth}
                  onReady={(instance) =>
                    handleCanvasReady(page.id, instance)
                  }
                  onDispose={() => handleCanvasDispose(page.id)}
                />
              </div>
            ))}

            <Button
              className="whiteboard-add-page-button"
              icon={<Plus size={18} />}
              onClick={addPage}
            >
              Add new page
            </Button>
          </div>

          <div className="whiteboard-bottom-controls">
            <Button
              size="small"
              icon={<ZoomOut size={15} />}
              onClick={() => changeZoom(-0.1)}
            />

            <span>{zoom}%</span>

            <Button
              size="small"
              icon={<ZoomIn size={15} />}
              onClick={() => changeZoom(0.1)}
            />

            <Tooltip title="Fit active page">
              <Button
                size="small"
                icon={<Maximize size={15} />}
                onClick={fitCanvas}
              />
            </Tooltip>
          </div>
        </section>

        <WhiteboardSidebar objectCount={objectCount} />
      </main>
    </div>
  );
};

export default WhiteboardPage;