import { create } from 'zustand';
import { Scene, Project } from '@/types';

interface EditorState {
    // State
    currentProject: Project | null;
    scenes: Scene[];
    selectedSceneId: string | null;
    generatingSceneIds: string[];
    queuedSceneIds: string[]; // Scenes waiting in queue
    generationProgress: Record<string, number>;

    // Actions
    setProject: (project: Project | null) => void;
    setScenes: (scenes: Scene[]) => void;
    selectScene: (sceneId: string | null) => void;
    updateScene: (sceneId: string, data: Partial<Scene>) => void;
    addScene: (scene: Scene) => void;
    removeScene: (sceneId: string) => void;
    reorderScenes: (sceneIds: string[]) => void;
    setGenerating: (sceneId: string, isGenerating: boolean) => void;
    setQueued: (sceneIds: string[]) => void; // Mark scenes as queued
    removeFromQueue: (sceneId: string) => void; // Remove from queue when started/completed
    setProgress: (sceneId: string, progress: number) => void;
    clearProgress: (sceneId: string) => void;
    reset: () => void;
}

export const useEditorStore = create<EditorState>((set) => ({
    // Initial state
    currentProject: null,
    scenes: [],
    selectedSceneId: null,
    generatingSceneIds: [],
    queuedSceneIds: [],
    generationProgress: {},

    // Actions
    setProject: (project) => set({ currentProject: project }),

    setScenes: (scenes) => set({ scenes }),

    selectScene: (sceneId) => set({ selectedSceneId: sceneId }),

    updateScene: (sceneId, data) => set((state) => ({
        scenes: state.scenes.map((s) =>
            s.id === sceneId ? { ...s, ...data } : s
        ),
    })),

    addScene: (scene) => set((state) => ({
        scenes: [...state.scenes, scene],
    })),

    removeScene: (sceneId) => set((state) => ({
        scenes: state.scenes.filter((s) => s.id !== sceneId),
        selectedSceneId: state.selectedSceneId === sceneId
            ? null
            : state.selectedSceneId,
    })),

    reorderScenes: (sceneIds) => set((state) => {
        const sceneMap = new Map(state.scenes.map((s) => [s.id, s]));
        const reordered = sceneIds
            .map((id, index) => {
                const scene = sceneMap.get(id);
                return scene ? { ...scene, order: index } : null;
            })
            .filter((s): s is Scene => s !== null);
        return { scenes: reordered };
    }),

    setGenerating: (sceneId, isGenerating) => set((state) => {
        if (isGenerating) {
            return {
                generatingSceneIds: state.generatingSceneIds.includes(sceneId)
                    ? state.generatingSceneIds
                    : [...state.generatingSceneIds, sceneId],
                // Remove from queued when it starts generating
                queuedSceneIds: state.queuedSceneIds.filter((id) => id !== sceneId),
            };
        }
        return {
            generatingSceneIds: state.generatingSceneIds.filter((id) => id !== sceneId),
        };
    }),

    setQueued: (sceneIds) => set((state) => ({
        queuedSceneIds: Array.from(new Set([...state.queuedSceneIds, ...sceneIds])),
    })),

    removeFromQueue: (sceneId) => set((state) => ({
        queuedSceneIds: state.queuedSceneIds.filter((id) => id !== sceneId),
    })),

    setProgress: (sceneId, progress) => set((state) => ({
        generationProgress: {
            ...state.generationProgress,
            [sceneId]: progress,
        },
    })),

    clearProgress: (sceneId) => set((state) => {
        const newProgress = { ...state.generationProgress };
        delete newProgress[sceneId];
        return { generationProgress: newProgress };
    }),

    reset: () => set({
        currentProject: null,
        scenes: [],
        selectedSceneId: null,
        generatingSceneIds: [],
        queuedSceneIds: [],
        generationProgress: {},
    }),
}));
