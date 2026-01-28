'use client';

import { useState, useRef, useEffect } from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, GripVertical, Loader2, Video, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Scene } from '@/types';

interface FilmStripProps {
    scenes: Scene[];
    selectedSceneId: string | null;
    generatingSceneIds: string[];
    queuedSceneIds: string[];
    generationProgress: Record<string, number>;
    onSelectScene: (sceneId: string | null) => void;
    onReorderScenes: (sceneIds: string[]) => void;
    onAddScene: () => void;
    onDeleteScene: (sceneId: string) => void;
}

interface SortableSceneItemProps {
    scene: Scene;
    isSelected: boolean;
    isGenerating: boolean;
    isQueued: boolean;
    progress: number;
    onSelect: () => void;
    onDelete: () => void;
}

function SortableSceneItem({
    scene,
    isSelected,
    isGenerating,
    isQueued,
    progress,
    onSelect,
    onDelete,
}: SortableSceneItemProps) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: scene.id });

    // Lazy loading for thumbnail
    const thumbnailRef = useRef<HTMLDivElement>(null);
    const [shouldLoadThumbnail, setShouldLoadThumbnail] = useState(false);
    const [isThumbnailLoaded, setIsThumbnailLoaded] = useState(false);

    useEffect(() => {
        const node = thumbnailRef.current;
        if (!node || typeof IntersectionObserver === 'undefined') {
            setShouldLoadThumbnail(true);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setShouldLoadThumbnail(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '100px' }
        );

        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={cn(
                'group relative flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-lg border cursor-pointer transition-all duration-200',
                isSelected
                    ? 'border-primary bg-primary/5 ring-2 ring-primary shadow-md'
                    : 'border-border hover:border-primary/50 hover:bg-muted/50 hover:shadow-sm',
                isDragging && 'opacity-50 shadow-xl scale-105',
                isGenerating && 'border-yellow-500/50',
                isQueued && !isGenerating && 'border-blue-500/50'
            )}
            onClick={onSelect}
        >
            {/* Drag handle */}
            <div
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing p-0.5 sm:p-1 hover:bg-muted rounded touch-none"
                onClick={(e) => e.stopPropagation()}
            >
                <GripVertical className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
            </div>

            {/* Thumbnail with Lazy Loading */}
            <div
                ref={thumbnailRef}
                className="relative w-12 h-8 sm:w-16 sm:h-10 rounded overflow-hidden bg-muted flex-shrink-0"
            >
                {!shouldLoadThumbnail ? (
                    // Skeleton placeholder before lazy load
                    <Skeleton className="w-full h-full" />
                ) : scene.thumbnailUrl ? (
                    <>
                        {!isThumbnailLoaded && <Skeleton className="absolute inset-0" />}
                        <img
                            src={scene.thumbnailUrl}
                            alt={`Scene ${scene.order + 1}`}
                            className={cn(
                                "w-full h-full object-cover transition-opacity",
                                isThumbnailLoaded ? "opacity-100" : "opacity-0"
                            )}
                            onLoad={() => setIsThumbnailLoaded(true)}
                            loading="lazy"
                        />
                    </>
                ) : scene.videoUrl ? (
                    <>
                        {!isThumbnailLoaded && <Skeleton className="absolute inset-0" />}
                        <video
                            src={scene.videoUrl}
                            className={cn(
                                "w-full h-full object-cover transition-opacity",
                                isThumbnailLoaded ? "opacity-100" : "opacity-0"
                            )}
                            onLoadedData={() => setIsThumbnailLoaded(true)}
                            muted
                            playsInline
                            preload="metadata"
                        />
                    </>
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <Video className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                )}

                {/* Queued overlay */}
                {isQueued && !isGenerating && (
                    <div className="absolute inset-0 bg-blue-500/30 flex items-center justify-center">
                        <div className="text-[8px] sm:text-[10px] text-white font-medium bg-blue-600/80 px-1 rounded">
                            QUEUED
                        </div>
                    </div>
                )}

                {/* Generating overlay with progress */}
                {isGenerating && (
                    <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-0.5">
                        <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 text-white animate-spin" />
                        {progress > 0 && (
                            <span className="text-[8px] sm:text-[10px] text-white font-medium">
                                {progress}%
                            </span>
                        )}
                    </div>
                )}

            </div>

            {/* Status indicator dot - positioned on the item, not thumbnail */}
            {scene.status === 'completed' && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-green-500 border-2 border-background shadow-sm" />
            )}
            {(scene.status === 'generating' || isGenerating) && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-yellow-500 border-2 border-background shadow-sm animate-pulse" />
            )}
            {isQueued && !isGenerating && scene.status !== 'generating' && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-blue-500 border-2 border-background shadow-sm animate-pulse" />
            )}
            {scene.status === 'failed' && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-red-500 border-2 border-background shadow-sm" />
            )}

            {/* Scene info */}
            <div className="flex-1 min-w-0">
                <p className="text-[10px] sm:text-xs font-medium truncate">
                    Scene {scene.order + 1}
                </p>
                <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
                    {scene.duration}s
                </p>
            </div>

            {/* Delete button */}
            <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 sm:h-6 sm:w-6 opacity-0 group-hover:opacity-100 sm:transition-opacity flex-shrink-0"
                onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                }}
            >
                <Trash2 className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-muted-foreground hover:text-destructive" />
            </Button>
        </div>
    );
}

export default function FilmStrip({
    scenes,
    selectedSceneId,
    generatingSceneIds,
    queuedSceneIds,
    generationProgress,
    onSelectScene,
    onReorderScenes,
    onAddScene,
    onDeleteScene,
}: FilmStripProps) {
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            const oldIndex = scenes.findIndex((s) => s.id === active.id);
            const newIndex = scenes.findIndex((s) => s.id === over.id);
            const newOrder = arrayMove(scenes, oldIndex, newIndex);
            onReorderScenes(newOrder.map((s) => s.id));
        }
    };

    return (
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-2 sm:p-3 border-b">
                <h3 className="text-xs sm:text-sm font-semibold">Scenes</h3>
                <span className="text-[10px] sm:text-xs text-muted-foreground">
                    {scenes.length} scene{scenes.length !== 1 ? 's' : ''}
                </span>
            </div>

            {/* Scene list */}
            <div className="flex-1 overflow-y-auto p-1.5 sm:p-2 space-y-1.5 sm:space-y-2">
                {scenes.length === 0 ? (
                    <div className="text-center py-6 sm:py-8 text-muted-foreground">
                        <Video className="h-6 w-6 sm:h-8 sm:w-8 mx-auto mb-2 opacity-50" />
                        <p className="text-xs sm:text-sm">No scenes yet</p>
                        <p className="text-[10px] sm:text-xs">Add a scene to get started</p>
                    </div>
                ) : (
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext
                            items={scenes.map((s) => s.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            {scenes.map((scene) => (
                                <SortableSceneItem
                                    key={scene.id}
                                    scene={scene}
                                    isSelected={selectedSceneId === scene.id}
                                    isGenerating={generatingSceneIds.includes(scene.id)}
                                    isQueued={queuedSceneIds.includes(scene.id)}
                                    progress={generationProgress[scene.id] || 0}
                                    onSelect={() => onSelectScene(scene.id)}
                                    onDelete={() => onDeleteScene(scene.id)}
                                />
                            ))}
                        </SortableContext>
                    </DndContext>
                )}
            </div>

            {/* Add scene button */}
            <div className="p-2 sm:p-3 border-t">
                <Button
                    variant="outline"
                    className="w-full h-8 sm:h-9 text-xs sm:text-sm"
                    onClick={onAddScene}
                >
                    <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2" />
                    Add Scene
                </Button>
            </div>
        </div>
    );
}
