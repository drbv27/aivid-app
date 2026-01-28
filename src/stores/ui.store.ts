import { create } from 'zustand';

interface UiState {
    // Modal states
    isMasterPromptOpen: boolean;
    isProjectFormOpen: boolean;
    isDeleteConfirmOpen: boolean;
    deleteConfirmSceneId: string | null;

    // Layout states
    isFilmStripCollapsed: boolean;
    isTimelineExpanded: boolean;

    // Actions
    openMasterPrompt: () => void;
    closeMasterPrompt: () => void;
    openProjectForm: () => void;
    closeProjectForm: () => void;
    openDeleteConfirm: (sceneId: string) => void;
    closeDeleteConfirm: () => void;
    toggleFilmStrip: () => void;
    toggleTimeline: () => void;
}

export const useUiStore = create<UiState>((set) => ({
    // Initial modal states
    isMasterPromptOpen: false,
    isProjectFormOpen: false,
    isDeleteConfirmOpen: false,
    deleteConfirmSceneId: null,

    // Initial layout states
    isFilmStripCollapsed: false,
    isTimelineExpanded: false,

    // Modal actions
    openMasterPrompt: () => set({ isMasterPromptOpen: true }),
    closeMasterPrompt: () => set({ isMasterPromptOpen: false }),
    openProjectForm: () => set({ isProjectFormOpen: true }),
    closeProjectForm: () => set({ isProjectFormOpen: false }),
    openDeleteConfirm: (sceneId) => set({
        isDeleteConfirmOpen: true,
        deleteConfirmSceneId: sceneId
    }),
    closeDeleteConfirm: () => set({
        isDeleteConfirmOpen: false,
        deleteConfirmSceneId: null
    }),

    // Layout actions
    toggleFilmStrip: () => set((state) => ({
        isFilmStripCollapsed: !state.isFilmStripCollapsed
    })),
    toggleTimeline: () => set((state) => ({
        isTimelineExpanded: !state.isTimelineExpanded
    })),
}));
