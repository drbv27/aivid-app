'use client';

import { useEffect, useCallback, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Wand2, Play, Loader2, X, Layers, Download } from 'lucide-react';
import { useProject } from '@/hooks/use-projects';
import { useScenes } from '@/hooks/use-scenes';
import { useGeneration } from '@/hooks/use-generation';
import { useGenerationSSE } from '@/hooks/use-sse';
import { useEditorStore } from '@/stores/editor.store';
import { useUiStore } from '@/stores/ui.store';
import FilmStrip from '@/components/editor/FilmStrip';
import SceneCard from '@/components/editor/SceneCard';
import MasterPrompt from '@/components/editor/MasterPrompt';
import Timeline from '@/components/editor/Timeline';
import GenerationProgress from '@/components/editor/GenerationProgress';
import ExportDialog from '@/components/editor/ExportDialog';
import { ErrorBoundary } from '@/components/error-boundary';
import { EditorSkeleton } from '@/components/skeletons';
import { Button } from '@/components/ui/button';
import { ScenePrompt, Scene } from '@/types';
import { cn } from '@/lib/utils';

// Helper to compare scene arrays by IDs and update timestamps
function scenesAreEqual(a: Scene[] | undefined, b: Scene[] | undefined): boolean {
    if (!a && !b) return true;
    if (!a || !b) return false;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
        if (a[i].id !== b[i].id || a[i].updatedAt !== b[i].updatedAt) {
            return false;
        }
    }
    return true;
}

interface EditorPageProps {
    params: { projectId: string };
}

export default function EditorPage({ params }: EditorPageProps) {
    const { projectId } = params;
    const router = useRouter();

    // Mobile sidebar state
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    // Export dialog state
    const [isExportOpen, setIsExportOpen] = useState(false);

    // Data fetching
    const { project, isLoading: projectLoading } = useProject(projectId);
    const {
        scenes: scenesData,
        isLoading: scenesLoading,
        createScene,
        createBatchScenes,
        updateScene,
        deleteScene,
        reorderScenes,
    } = useScenes(projectId);

    // Store state
    const {
        scenes,
        setScenes,
        setProject,
        selectedSceneId,
        selectScene,
        generatingSceneIds,
        queuedSceneIds,
        generationProgress,
        addScene,
        removeScene,
        reorderScenes: reorderScenesLocal,
        updateScene: updateSceneLocal,
        setQueued,
    } = useEditorStore();

    const {
        isMasterPromptOpen,
        openMasterPrompt,
        closeMasterPrompt,
    } = useUiStore();

    // Generation
    const { generate, generateBatch, cancelGeneration } = useGeneration();

    // SSE connection for real-time updates
    useGenerationSSE();

    // Refs to track previous data and prevent infinite loops
    const prevProjectId = useRef<string | null>(null);
    const prevScenesRef = useRef<Scene[] | undefined>(undefined);

    // Sync project to store (only when project ID changes)
    useEffect(() => {
        if (project && project.id !== prevProjectId.current) {
            prevProjectId.current = project.id;
            setProject(project);
        }
    }, [project, setProject]);

    // Sync scenes to store (only when scenes actually change)
    useEffect(() => {
        if (scenesData && !scenesAreEqual(scenesData, prevScenesRef.current)) {
            prevScenesRef.current = scenesData;
            setScenes(scenesData);
        }
    }, [scenesData, setScenes]);

    // Get selected scene
    const selectedScene = scenes.find((s) => s.id === selectedSceneId);

    // Handlers
    const handleAddScene = useCallback(async () => {
        try {
            const newScene = await createScene.mutateAsync({
                prompt: '',
                duration: 6,
            });
            addScene(newScene);
            selectScene(newScene.id);
        } catch (error) {
            console.error('Failed to create scene:', error);
        }
    }, [createScene, addScene, selectScene]);

    const handleDeleteScene = useCallback(async (sceneId: string) => {
        try {
            await deleteScene.mutateAsync(sceneId);
            removeScene(sceneId);
        } catch (error) {
            console.error('Failed to delete scene:', error);
        }
    }, [deleteScene, removeScene]);

    const handleReorderScenes = useCallback(async (sceneIds: string[]) => {
        // Optimistic update
        reorderScenesLocal(sceneIds);
        try {
            await reorderScenes.mutateAsync(sceneIds);
        } catch (error) {
            console.error('Failed to reorder scenes:', error);
            // Revert on error by refetching
        }
    }, [reorderScenes, reorderScenesLocal]);

    const handleUpdateScene = useCallback(async (data: { prompt?: string; duration?: number; referenceImage?: string }) => {
        if (!selectedSceneId) return;
        // Optimistic update
        updateSceneLocal(selectedSceneId, data);
        try {
            await updateScene.mutateAsync({ sceneId: selectedSceneId, data });
        } catch (error) {
            console.error('Failed to update scene:', error);
        }
    }, [selectedSceneId, updateScene, updateSceneLocal]);

    const handleGenerateScene = useCallback(async () => {
        if (!selectedSceneId) return;
        try {
            await generate.mutateAsync(selectedSceneId);
        } catch (error) {
            console.error('Failed to start generation:', error);
        }
    }, [selectedSceneId, generate]);

    const handleGenerateAll = useCallback(async () => {
        // Get all scenes that will be generated (draft with prompt)
        const scenesToGenerate = scenes.filter(
            (s) => s.status === 'draft' && s.prompt.trim()
        );

        // Mark them as queued immediately for better UX
        if (scenesToGenerate.length > 0) {
            setQueued(scenesToGenerate.map((s) => s.id));
        }

        try {
            await generateBatch.mutateAsync({ projectId });
        } catch (error) {
            console.error('Failed to start batch generation:', error);
        }
    }, [projectId, generateBatch, scenes, setQueued]);

    const handleCreateScenes = useCallback(async (prompts: ScenePrompt[]) => {
        try {
            const newScenes = await createBatchScenes.mutateAsync(
                prompts.map((p) => ({
                    prompt: p.prompt,
                    duration: 6,
                }))
            );
            newScenes.forEach((scene) => addScene(scene));
            if (newScenes.length > 0) {
                selectScene(newScenes[0].id);
            }
        } catch (error) {
            console.error('Failed to create scenes:', error);
        }
    }, [createBatchScenes, addScene, selectScene]);

    const handleCancelGeneration = useCallback(async (sceneId: string) => {
        try {
            await cancelGeneration.mutateAsync(sceneId);
        } catch (error) {
            console.error('Failed to cancel generation:', error);
        }
    }, [cancelGeneration]);

    // Loading state with skeleton
    if (projectLoading || scenesLoading) {
        return <EditorSkeleton />;
    }

    // Project not found
    if (!project) {
        return (
            <div className="h-screen flex flex-col items-center justify-center gap-4">
                <p className="text-muted-foreground">Project not found</p>
                <Button variant="outline" onClick={() => router.push('/projects')}>
                    Back to Projects
                </Button>
            </div>
        );
    }

    const hasScenesToGenerate = scenes.some(
        (s) => s.status === 'draft' && s.prompt.trim()
    );

    // Close sidebar when scene is selected on mobile
    const handleSelectScene = (sceneId: string | null) => {
        selectScene(sceneId);
        setIsSidebarOpen(false);
    };

    return (
        <div className="h-screen flex flex-col overflow-hidden">
            {/* Header */}
            <header className="h-12 md:h-14 border-b flex items-center justify-between px-2 sm:px-4 flex-shrink-0 bg-background z-30">
                <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                    {/* Back button */}
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 sm:h-9 sm:w-9 flex-shrink-0"
                        onClick={() => router.push('/projects')}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>

                    {/* Mobile: Scenes drawer toggle */}
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 sm:h-9 sm:w-9 flex-shrink-0 md:hidden"
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    >
                        <Layers className="h-4 w-4" />
                    </Button>

                    {/* Project title */}
                    <div className="min-w-0">
                        <h1 className="font-bold text-sm sm:text-base truncate">
                            {project.name}
                        </h1>
                        {project.description && (
                            <p className="text-xs text-muted-foreground truncate max-w-[150px] sm:max-w-md hidden sm:block">
                                {project.description}
                            </p>
                        )}
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-1 sm:gap-2 flex-shrink-0">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={openMasterPrompt}
                        className="h-8 px-2 sm:px-3"
                    >
                        <Wand2 className="h-4 w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Master Prompt</span>
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsExportOpen(true)}
                        className="h-8 px-2 sm:px-3"
                    >
                        <Download className="h-4 w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Export</span>
                    </Button>
                    <Button
                        size="sm"
                        onClick={handleGenerateAll}
                        disabled={generateBatch.isPending || !hasScenesToGenerate}
                        className="h-8 px-2 sm:px-3"
                    >
                        {generateBatch.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <>
                                <Play className="h-4 w-4 sm:mr-2" />
                                <span className="hidden sm:inline">Generate All</span>
                            </>
                        )}
                    </Button>
                </div>
            </header>

            {/* Global generation progress bar */}
            {(generatingSceneIds.length > 0 || queuedSceneIds.length > 0) && (
                <div className="h-8 bg-muted/50 border-b flex items-center justify-center gap-2 px-4">
                    <Loader2 className="h-3 w-3 animate-spin text-primary" />
                    <span className="text-xs text-muted-foreground">
                        Generating {generatingSceneIds.length > 0 ? generatingSceneIds.length : 0} of {generatingSceneIds.length + queuedSceneIds.length} video{(generatingSceneIds.length + queuedSceneIds.length) !== 1 ? 's' : ''}
                        {queuedSceneIds.length > 0 && generatingSceneIds.length > 0 && (
                            <span className="text-blue-500 ml-1">({queuedSceneIds.length} in queue)</span>
                        )}
                    </span>
                </div>
            )}

            {/* Main content */}
            <div className="flex-1 flex min-h-0 relative">
                {/* Mobile sidebar overlay */}
                {isSidebarOpen && (
                    <div
                        className="fixed inset-0 bg-black/50 z-40 md:hidden"
                        onClick={() => setIsSidebarOpen(false)}
                    />
                )}

                {/* Film Strip (sidebar) */}
                <aside
                    className={cn(
                        "fixed md:static inset-y-0 left-0 z-50 md:z-auto",
                        "w-64 lg:w-72 border-r bg-background flex-shrink-0",
                        "transform transition-transform duration-200 ease-in-out",
                        "top-12 md:top-0", // Account for header on mobile
                        "md:transform-none",
                        isSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
                    )}
                >
                    {/* Mobile close button */}
                    <div className="flex items-center justify-between p-2 border-b md:hidden">
                        <span className="text-sm font-medium">Scenes</span>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => setIsSidebarOpen(false)}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                    <div className="h-[calc(100%-44px)] md:h-full">
                        <ErrorBoundary>
                            <FilmStrip
                                scenes={scenes}
                                selectedSceneId={selectedSceneId}
                                generatingSceneIds={generatingSceneIds}
                                queuedSceneIds={queuedSceneIds}
                                generationProgress={generationProgress}
                                onSelectScene={handleSelectScene}
                                onReorderScenes={handleReorderScenes}
                                onAddScene={handleAddScene}
                                onDeleteScene={handleDeleteScene}
                            />
                        </ErrorBoundary>
                    </div>
                </aside>

                {/* Scene Editor (main) */}
                <main className="flex-1 p-2 sm:p-4 overflow-y-auto">
                    <ErrorBoundary>
                        {selectedScene ? (
                            <SceneCard
                                scene={selectedScene}
                                isGenerating={generatingSceneIds.includes(selectedScene.id)}
                                progress={generationProgress[selectedScene.id] || 0}
                                onUpdateScene={handleUpdateScene}
                                onGenerate={handleGenerateScene}
                            />
                        ) : (
                        <div className="h-full flex flex-col items-center justify-center text-muted-foreground px-4">
                            <Layers className="h-12 w-12 mb-4 opacity-50" />
                            <p className="text-base sm:text-lg mb-2 text-center">No scene selected</p>
                            <p className="text-sm mb-4 text-center">
                                {scenes.length === 0
                                    ? "Create your first scene to get started"
                                    : "Select a scene from the sidebar"
                                }
                            </p>
                            <div className="flex flex-col sm:flex-row gap-2">
                                <Button
                                    variant="outline"
                                    onClick={handleAddScene}
                                    className="w-full sm:w-auto"
                                >
                                    Add Scene
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={openMasterPrompt}
                                    className="w-full sm:w-auto"
                                >
                                    <Wand2 className="h-4 w-4 mr-2" />
                                    Use Master Prompt
                                </Button>
                            </div>
                        </div>
                        )}
                    </ErrorBoundary>
                </main>
            </div>

            {/* Timeline (bottom) - hidden on mobile */}
            <footer className="h-20 md:h-24 border-t flex-shrink-0 hidden sm:block">
                <ErrorBoundary>
                    <Timeline
                        scenes={scenes}
                        selectedSceneId={selectedSceneId}
                        generatingSceneIds={generatingSceneIds}
                        onSelectScene={selectScene}
                    />
                </ErrorBoundary>
            </footer>

            {/* Modals */}
            <MasterPrompt
                isOpen={isMasterPromptOpen}
                onClose={closeMasterPrompt}
                onCreateScenes={handleCreateScenes}
            />

            {/* Generation Progress */}
            {generatingSceneIds.length > 0 && (
                <GenerationProgress
                    scenes={scenes}
                    generatingSceneIds={generatingSceneIds}
                    generationProgress={generationProgress}
                    onCancelGeneration={handleCancelGeneration}
                />
            )}

            {/* Export Dialog */}
            <ExportDialog
                isOpen={isExportOpen}
                onClose={() => setIsExportOpen(false)}
                projectId={projectId}
                projectName={project.name}
                scenes={scenes}
                selectedSceneId={selectedSceneId}
            />
        </div>
    );
}
