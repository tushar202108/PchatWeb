<div align="center">

# 🔐 pChat (Private Chats)
### **Zero-Message-Database. Real-Time. Cross-Platform Private Messaging.**

[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20Linux-0078D6?style=for-the-badge&logo=windows&logoColor=white)](#)
[![Encryption](https://img.shields.io/badge/Security-End--to--End%20Encrypted-20C982?style=for-the-badge&logo=letsencrypt&logoColor=white)](#)
[![Zero-DB](https://img.shields.io/badge/Storage-Zero--Message--Database-FF4B4B?style=for-the-badge&logo=databricks&logoColor=white)](#)
[![WebSockets](https://img.shields.io/badge/Protocol-WebSockets-orange?style=for-the-badge&logo=socket.io&logoColor=white)](#)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](#)

*A high-speed, WhatsApp-style private chat application engineered for secure campus communication and privacy-first users—featuring End-to-End Encryption, Zero-Message-Database architecture, Gmail OTP signup, one-view ephemeral media, custom theme color & font customization, per-chat wallpapers, real-time calling, built-in picture editor, group whiteboards, and full group administration.*

[Features](#-features) • [Screenshots](#-screenshots) • [Architecture](#-architecture--how-it-works) • [Installation](#-installation) • [Security Vision](#-future-security-vision)

</div>

---

## ✨ Why pChat?

**pChat (Private Chats)** gives you a familiar, WhatsApp-like messaging experience with full privacy control. Built for **secure campus chat** and privacy-focused teams, pChat enforces a **Zero-Message-Database** model:

- **No message history stored in a database**
- **No pictures, documents, or shared links stored in a database**
- **End-to-End Encryption (E2EE)** so only sender and recipient clients read payloads
- **Real-time WebSocket delivery** across **Windows** and **Linux**

---

## 🚀 Features

### 🔒 Security, Privacy & Zero-Message-Database Architecture
| Feature | Details |
| :--- | :--- |
| 🛡️ **End-to-End Encryption (E2EE)** | Messages, images, documents, and links are encrypted on the sender client and decrypted only on the recipient client. |
| 🚫 **Zero-Message-Database Storage** | Messages, pictures, documents, and links are **never stored in a database**. Data stays on user devices rather than a central database. |
| 📧 **Gmail OTP Authentication** | Sign up and verify user accounts using a One-Time Password (OTP) sent to Gmail. |
| 👁️ **One-View (Once View) Media & Messages** | Send photos, documents, or messages set to **Once View** so they clear after being viewed once. |
| 🏫 **Secure Campus Chat** | Built for private, low-latency messaging within a campus network or community. |

### 💬 Messaging, Status, Calling & Shared Media
| Feature | Details |
| :--- | :--- |
| ⚡ **Real-Time WebSockets** | Instant message delivery and live state synchronization over WebSockets. |
| 📞 **Audio & Video Calling** | Real-time calling support integrated into conversations. |
| 🟢 **Online / Offline Status** | Live presence tracking showing when users are online or offline. |
| ✔️ **Read Receipts & Acknowledgements** | Delivery acknowledgements and read receipts so senders know when messages arrive and are read. |
| ↪️ **Forward Message** | Forward messages and shared items across chats and groups. |
| 🗑️ **Delete for Everyone** | Remove sent messages across participants in the conversation. |
| 🖼️ **Media Sharing, Shared Media Gallery & Picture Editor** | Share pictures, documents, and links directly in chat, edit images with the built-in **Picture Editor**, and browse files in the **Shared Media Gallery**. |

### 👥 Group Management & Collaboration
| Feature | Details |
| :--- | :--- |
| 👨‍👩‍👧‍👦 **Group Creation** | Create group chats for classes, clubs, or project teams. |
| 🎨 **Interactive Group Whiteboard** | Built-in multi-page canvas for groups featuring freehand drawing, shapes, text boxes, color palettes, layer management, undo/redo, local saving, and **PDF export**. |
| 👑 **Multiple Admins** | Assign multiple group admins to share moderation and group management. |
| 🚫 **Remove Action for Admin** | Admins can remove members from the group. |
| 🚪 **Leave Group** | Members can leave a group at any time. |

### 🎨 Customization & Cross-Platform Support
| Feature | Details |
| :--- | :--- |
| 🖌️ **Custom Theme Color & Font** | Customize theme colors and font styles to match your visual preference or workflow requirement. |
| 🖼️ **Conversation-Based Wallpaper & Custom Wallpaper** | Set a **custom wallpaper** per conversation or keep the **default theme**. |
| 🌗 **Custom Theme & Default Theme** | Switch seamlessly between the **default theme** and your **custom theme** settings. |
| 💻 **Easy to Install (Windows & Linux)** | Simple setup and native compatibility for both **Windows** and **Linux**. |

---

## 🖼️ Screenshots

### Authentication & Core Workspace
<div align="center">
  <img width="1243" height="1029" alt="pChat authentication and onboarding view" src="https://github.com/user-attachments/assets/8358bf28-1cf5-4f6d-b2f3-572e301d5d5f" />
  <p><sub><b>Account Access & Gmail OTP Onboarding:</b> Sign in or register securely using One-Time Password (OTP) verification via Gmail before entering the encrypted messaging workspace.</sub></p>

  <img width="1239" height="1032" alt="pChat chat workspace overview" src="https://github.com/user-attachments/assets/db7c127f-04bd-4f77-aa48-173c6e67eda6" />
  <p><sub><b>Main Chat Workspace Overview:</b> Clean desktop layout displaying active direct messages, group conversations, live online/offline presence indicators, and quick navigation.</sub></p>

  <img width="1239" height="1023" alt="pChat messaging and conversation view" src="https://github.com/user-attachments/assets/cbe55be5-a8c3-4d0e-b5b0-ec8e304107a4" />
  <p><sub><b>Real-Time Conversation View:</b> Instant WebSocket message delivery with delivery acknowledgements, read receipts, and responsive chat bubbles without persisting chat history to a database.</sub></p>
</div>

### Messaging, Media, Groups, Once View, Picture Editor & Custom Theme
<div align="center">
  <img width="1670" height="1024" alt="pChat active conversation view" src="https://github.com/user-attachments/assets/0195d6eb-6961-41ee-8778-b0777f2b56cc" />
  <p><sub><b>Active Chat & Message Controls:</b> Full-width conversation view supporting live messaging, message forwarding, and deleting messages for everyone across the chat.</sub></p>

  <img width="1666" height="1020" alt="pChat shared media and message actions" src="https://github.com/user-attachments/assets/7ceebc63-888e-4e77-8231-fa8d492133da" />
  <p><sub><b>Shared Media Gallery & Picture Editor:</b> Browse shared images, documents, and links in one place, and prepare or annotate visuals using the integrated Picture Editor before sending.</sub></p>

  <img width="1672" height="1024" alt="pChat group chat and admin controls" src="https://github.com/user-attachments/assets/9a62d7b6-96f1-49af-a147-e2a7b5aabb2c" />
  <p><sub><b>Group Chat & Multi-Admin Management:</b> Collaborate in class, club, or project groups with multiple admin roles, member removal actions for admins, and an option to leave the group anytime.</sub></p>

  <img width="1669" height="1031" alt="pChat theme and wallpaper customization" src="https://github.com/user-attachments/assets/f4aef49f-e678-4e58-b77d-852d2168407c" />
  <p><sub><b>Custom Theme, Color, Font & Wallpaper Settings:</b> Personalize pChat with custom theme colors, font choices, and per-conversation wallpapers, or switch back to the default theme at any time.</sub></p>

  <img width="1666" height="1030" alt="pChat privacy and one-view options" src="https://github.com/user-attachments/assets/5e00ab6d-998c-4c9b-bd45-aa7c1194638f" />
  <p><sub><b>Once View Ephemeral Sharing:</b> Send sensitive photos, documents, or messages in <b>Once View</b> mode so they clear automatically after being viewed once.</sub></p>

  <img width="1666" height="1028" alt="pChat conversation settings" src="https://github.com/user-attachments/assets/dde11d54-735c-4d41-906b-31c8309d44be" />
  <p><sub><b>Conversation Preferences & Controls:</b> Manage individual chat options, custom backgrounds, and conversation-level actions from a single panel.</sub></p>
</div>

### Group Whiteboard
<div align="center">
  <img width="1917" height="1032" alt="pChat group whiteboard canvas with drawing tools, layers, and PDF export" src="https://github.com/user-attachments/assets/8704151a-331a-41c5-b100-8f2c2bc4833f" />
  <p><sub><b>Interactive Group Whiteboard:</b> Multi-page collaborative canvas (<code>1 / 3</code>) for groups with selection, pen, shape, line/arrow, text, and color/stroke tools, undo/redo, zoom controls, a <b>Board layers</b> panel, local saving, and one-click <b>Export PDF</b>.</sub></p>
</div>

### Calling Feature
<div align="center">
  <img width="1671" height="1030" alt="pChat calling interface view 1" src="https://github.com/user-attachments/assets/863e4e1b-0662-44c4-8b10-7f176cfcacab" />
  <p><sub><b>Call Initiation & Outgoing State:</b> Start a real-time call directly from a conversation with clear call status indicators.</sub></p>

  <img width="1668" height="1027" alt="pChat calling interface view 2" src="https://github.com/user-attachments/assets/c0444100-53c9-41d4-bc9c-b8a7f02a4453" />
  <p><sub><b>Incoming & Connecting Call View:</b> Displays caller details and connection progress while establishing the real-time session.</sub></p>

  <img width="1670" height="1031" alt="pChat calling interface view 3" src="https://github.com/user-attachments/assets/4ef02d38-8819-4c30-bed7-5dee1ced19e7" />
  <p><sub><b>Active Call Session:</b> Live call screen showing active connection status and quick call controls.</sub></p>

  <img width="1668" height="1028" alt="pChat calling interface view 4" src="https://github.com/user-attachments/assets/a2bfbcea-a1a3-44cd-9c25-114ec0d41fc9" />
  <p><sub><b>Audio & Media Call Controls:</b> Mute/unmute microphone, toggle camera/video, and manage call state seamlessly during a conversation.</sub></p>

  <img width="1662" height="1030" alt="pChat calling interface view 5" src="https://github.com/user-attachments/assets/d34c827d-f7b1-4a56-91bf-d161e40ade15" />
  <p><sub><b>Call Layout & Participant View:</b> Focused call view keeping participant status and action buttons accessible without clutter.</sub></p>

  <img width="1670" height="1026" alt="pChat calling interface view 6" src="https://github.com/user-attachments/assets/07aa55b0-6836-40a6-ba46-c539104041bf" />
  <p><sub><b>Call End & Return to Chat:</b> Cleanly end the call and return immediately to your encrypted chat thread.</sub></p>
</div>

---

## 🧠 Architecture & How It Works

pChat routes encrypted traffic over WebSockets without persisting messages, pictures, documents, or links in a database.

```text
┌─────────────┐   1. Gmail OTP Auth & E2EE Payload   ┌──────────────────────┐
│  Sender     │ ───────────────────────────────────► │  WebSocket Server    │
│  (Windows / │                                      │                      │
│   Linux)    │ ◄─────────────────────────────────── │  ❌ No DB for msgs   │
└─────────────┘   4. Ack & Read Receipts             │  ❌ No DB for pics,  │
                                                     │     docs, or links   │
                                                     └──────────┬───────────┘
                                                                │
                                        ┌───────────────────────┴───────────────────────┐
                                        ▼ (Recipient Online)                            ▼ (Recipient Offline)
                               ┌─────────────────┐                             ┌─────────────────┐
                               │   Recipient     │                             │  Pending Queue  │
                               │ • E2EE Decrypt  │                             │  (Flushed on    │
                               │ • Shared Media  │                             │   Reconnect)    │
                               │ • Once View     │                             └─────────────────┘
                               └─────────────────┘
```

---

## 📦 Installation

> Update the release URLs or installer filenames below to match your repository's release assets.

### Windows
1. Download the latest Windows installer (`.exe` / `.msi`) from the **Releases** page.
2. Run the installer and complete setup.
3. Launch **pChat** and verify your account via **Gmail OTP**.

### Linux
1. Download the latest Linux package (`.AppImage` / `.deb`) from the **Releases** page.
2. If using an `.AppImage`, make it executable and run it:
   ```bash
   chmod +x pChat-*.AppImage
   ./pChat-*.AppImage
   ```
   *(Note: `FUSE` may be required to run `.AppImage` builds on some distributions.)*
3. Launch **pChat** and verify your account via **Gmail OTP**.

---

## 🛡️ Future Security Vision

- **Client-Side Key Management & Verification:** Expanded key-fingerprint verification and session controls.
- **Ephemeral Delivery Guarantees:** Tightening transient routing behavior so undelivered payloads never become persistent database records.
- **Real-Time Multi-User Whiteboard Sync:** Live WebSocket cursor and canvas synchronization across group members.
- **Campus & Enterprise Deployment Controls:** Configurable network/domain policies for private campus and team rollouts.

---

## 📄 License

Distributed under the **MIT License**. See `LICENSE` for more information.
