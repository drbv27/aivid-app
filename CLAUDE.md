# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build and Development Commands

```bash
npm run dev      # Start development server (localhost:3000)
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Run ESLint
```

## Architecture Overview

This is an AI video generation app built with Next.js 14 (App Router). Users create projects containing scenes, each scene has a prompt that generates video via an external API.

### Key Patterns

**State Management**: Dual-layer approach
- Zustand stores (`src/stores/`) for UI state and optimistic updates
- React Query (`@tanstack/react-query`) for server state and caching
- Editor store syncs with React Query data but allows optimistic local updates

**API Layer**: Axios client with JWT auth (`src/lib/api.ts`)
- Auto-attaches Bearer token from auth store
- Handles 401 with token refresh flow
- Backend URL from `NEXT_PUBLIC_API_URL` env var

**Real-time Updates**: SSE connection (`src/hooks/use-sse.ts`)
- `useGenerationSSE` hook connects to `/events/generations` endpoint
- Handles generation progress, completion, and failure events
- Auto-reconnect with exponential backoff

### Route Structure

- `(auth)/` - Public auth routes (login, register)
- `(dashboard)/` - Protected routes with shared layout
- `editor/[projectId]/` - Main editor interface

### Core Data Flow

1. `AuthProvider` gates protected routes, redirects unauthenticated users
2. Projects list at `/projects`, each opens editor at `/editor/[projectId]`
3. Editor loads project + scenes, syncs to `useEditorStore`
4. Scene modifications do optimistic local update, then API call
5. Generation triggers via `/generations` API, progress via SSE

### Component Organization

- `ui/` - shadcn/ui primitives (Button, Dialog, etc.)
- `editor/` - Editor-specific components (FilmStrip, SceneCard, Timeline)
- `forms/` - Form components with react-hook-form + zod validation
- `layout/` - Header, Footer, Sidebar
- `skeletons/` - Loading state components

### Type Definitions

All shared types in `src/types/index.ts`: User, Project, Scene, Generation, AIProvider

### Path Aliases

Use `@/*` to import from `src/*` (configured in tsconfig.json)
