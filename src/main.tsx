
import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { ConfigProvider } from "antd";
import AppRouter from "./app/router";
import { AuthProvider } from "./context/authContext";
import { WebSocketProvider } from "./context/WebSocketContext";
import "./index.css";
import { ThemeProvider } from "./theme/themeContext";
import GlobalBroadcastListener from "./context/GlobalWebSocketListener";
import { CallProvider } from "./context/CallProvider";
ReactDOM.createRoot(document.getElementById("root")!).render(
 <React.StrictMode>
  <ThemeProvider>
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "var(--primary)",
          borderRadius: 8,
          fontFamily: "Arial, sans-serif",
        },
      }}
    >
      <HashRouter>
        <AuthProvider>
          <WebSocketProvider>
             <GlobalBroadcastListener/>
               <CallProvider>  <AppRouter /></CallProvider>
          
          </WebSocketProvider>
        </AuthProvider>
      </HashRouter>
    </ConfigProvider>
  </ThemeProvider>
</React.StrictMode>
);
