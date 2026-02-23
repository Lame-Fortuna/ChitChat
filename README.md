# Chatterbox

> A minimal, real-time 1-on-1 messaging web application built for the Tars Full Stack Engineer Internship Challenge. Designed with a focus on speed, functional aesthetics, and real-time data synchronization.

---

## Architecture & Tech Stack

* **Framework:** Next.js 16 (App Router) & React 19
* **Language:** TypeScript
* **Backend & Database:** Convex (Real-time WebSocket subscriptions)
* **Authentication:** Clerk (with custom JWT integration)
* **Styling:** Tailwind CSS v4
* **Utilities:** `date-fns` (Timestamp formatting)

---

## Core Features

* **Secure Authentication:** User signup and login handled via Clerk, with automatic profile synchronization to the Convex database.
* **User Discovery:** Real-time client-side filtering to search for other registered users on the network.
* **Live Messaging:** Instantaneous 1-on-1 chat routing utilizing Convex real-time subscriptions.
* **Smart Auto-Scroll:** Chat intelligently scrolls to the bottom on new messages, or displays a floating action button if the user is reading history.
* **Responsive Layout:** A fluid dual-pane interface on desktop that collapses into a focused, navigable stack on mobile devices.
* **Graceful Handling:** Strict loading states and structural empty states to prevent layout shifts and blank screens.

---

## Local Development Setup

### 1. Install Dependencies
Ensure you have Node.js installed, then run:
```bash
npm install