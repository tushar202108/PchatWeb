
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("chatStorage", {
  getMessagesPage: (userId, conversationId, pageSize = 10, before = null) =>
    ipcRenderer.invoke(
      "chat:get-messages-page",
      userId,
      conversationId,
      pageSize,
      before
    ),
  saveConversations: (userId, conversations) =>
    ipcRenderer.invoke("chat:save-conversations", userId, conversations),

  getConversations: (userId) =>
    ipcRenderer.invoke("chat:get-conversations", userId),

  saveMessages: (userId, messages) =>
    ipcRenderer.invoke("chat:save-messages", userId, messages),

  getMessages: (userId, conversationId) =>
    ipcRenderer.invoke("chat:get-messages", userId, conversationId),

  getAllMessages: (userId) =>
    ipcRenderer.invoke("chat:get-all-messages", userId),

  deleteConversation: (userId, conversationId) =>
    ipcRenderer.invoke("chat:delete-conversation", userId, conversationId),

  deleteMessage: (userId, conversationId, messageId) =>
    ipcRenderer.invoke(
      "chat:delete-message",
      userId,
      conversationId,
      messageId
    ),
  updateMessage: (userId, conversationId, messageId, updates) =>
    ipcRenderer.invoke(
      "chat:update-message",
      userId,
      conversationId,
      messageId,
      updates
    ),
  clearMessages: (userId, conversationId) =>
    ipcRenderer.invoke("chat:clear-messages", userId, conversationId),
  saveAttachment: (payload) =>
    ipcRenderer.invoke("attachment:save", payload),

  getAttachment: (storageKey) =>
    ipcRenderer.invoke("attachment:read", storageKey),
  // Frameless window controls
  windowControls: {
    minimize: () => ipcRenderer.send("window:minimize"),
    maximize: () => ipcRenderer.send("window:maximize"),
    close: () => ipcRenderer.send("window:close"),
    
  },
  setViewOnceProtection: (enabled) =>
  ipcRenderer.invoke("view-once:set-protection", enabled),
});
contextBridge.exposeInMainWorld("wallpaperStorage", {
  getAll: () =>
    ipcRenderer.invoke("wallpaper:get-all"),

  read: (id) =>
    ipcRenderer.invoke("wallpaper:read", id),

  import: (payload) =>
    ipcRenderer.invoke("wallpaper:import", payload),

  delete: (id) =>
    ipcRenderer.invoke("wallpaper:delete", id),

  getSettings: () =>
    ipcRenderer.invoke("wallpaper:get-settings"),

  saveSettings: (settings) =>
    ipcRenderer.invoke("wallpaper:save-settings", settings),
});