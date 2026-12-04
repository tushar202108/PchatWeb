
import React from "react";
import {
    Navigate,
    Outlet,
    Route,
    Routes,
} from "react-router-dom";
import { Spin } from "antd";

import { useAuth } from "../context/authContext";
import Register from "../pages/Register";
import SignIn from "../pages/SignIn";
import CompleteProfile from "../pages/CompleteProfile";
import ChatPage from "../pages/ChatPage";
import WindowControls from "../components/ApplicationLayout/windowControl";
import PrivacyPage from "../pages/PrivacyPage";
import themeSelector from "../pages/themeSelector"
import WhiteboardPage from "../components/Whiteboard/WhiteboardPage";

function LoadingScreen() {
    return React.createElement(
        "div",
        { className: "loading-screen" },
        React.createElement(Spin, { size: "large" })
    );
}


function PublicRoute() {
    const { user, hasSession, isLoading } = useAuth();
    if (isLoading) {
        return React.createElement(LoadingScreen);
    }

    if (hasSession) {
        return React.createElement(
            Navigate,
            {
                to: user?.name ? "/chat" : "/complete-profile",
                replace: true,
            }
        );
    }

    return React.createElement(Outlet);
}


function ProtectedRoute() {
    const { user, isLoading } = useAuth();

    console.log("userSign", user)
    if (isLoading) return React.createElement(LoadingScreen);

    if (!user) {
        return React.createElement(Navigate, {
            to: "/signin",
            replace: true,
        });
    }

    if (!user.name) {
        return React.createElement(Navigate, {
            to: "/complete-profile",
            replace: true,
        });
    }

    return React.createElement(Outlet);
}


function ProfileRoute() {
    const { hasSession, isLoading } = useAuth();

    if (isLoading) {
        return React.createElement(LoadingScreen);
    }

    // No authenticated session means the user must sign in.
    if (!hasSession) {
        return React.createElement(Navigate, {
            to: "/signin",
            replace: true,
        });
    }

    return React.createElement(CompleteProfile);
}

export default function AppRouter() {
    const { isLoading } = useAuth();

    return React.createElement(
        "div",
        { className: "app-shell" },
        React.createElement(WindowControls),
        React.createElement(
            "div",
            { className: "app-content" },
            isLoading
                ? React.createElement(LoadingScreen)
                : React.createElement(
                    Routes,
                    null,

                    React.createElement(Route, {
                        path: "/",
                        element: React.createElement(Navigate, {
                            to: "/signin",
                            replace: true,
                        }),
                    }),

                    React.createElement(Route, {
                        element: React.createElement(PublicRoute),
                        children: [
                            React.createElement(Route, {
                                key: "register",
                                path: "/register",
                                element: React.createElement(Register),
                            }),
                            React.createElement(Route, {
                                key: "signin",
                                path: "/signin",
                                element: React.createElement(SignIn),
                            }),
                        ],
                    }),

                    React.createElement(Route, {
                        path: "/complete-profile",
                        element: React.createElement(ProfileRoute),
                    }),

                    React.createElement(Route, {
                        element: React.createElement(ProtectedRoute),
                        children: [
                            React.createElement(Route, {
                                key: "chat",
                                path: "/chat",
                                element: React.createElement(ChatPage),
                            }),

                            React.createElement(Route, {
                                key: "privacy",
                                path: "/privacy",
                                element: React.createElement(PrivacyPage),
                            }),
                            React.createElement(Route, {
                                key: "themeSelector",
                                path: "/themeSelector",
                                element: React.createElement(themeSelector),
                            }),
                        ],
                    }),
                      React.createElement(Route, {
                        key: "whiteboard",
                        path: "/whiteboard/:boardId",
                        element: React.createElement(WhiteboardPage),
                    }),
                    
                    React.createElement(Route, {
                        path: "*",
                        element: React.createElement(Navigate, {
                            to: "/",
                            replace: true,
                        }),
                    }),
                  
                )
        )
    );
}