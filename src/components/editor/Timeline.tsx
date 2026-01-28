'use client';

import { useMemo } from 'react';
import { Clock, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Scene } from '@/types';

interface TimelineProps {
    scenes: Scene[];
    selectedSceneId: string | null;
    generatingSceneIds: string[];
    onSelectScene: (sceneId: string) => void;
}

function formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins > 0) {
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    return `0:${secs.toString().padStart(2, '0')}`;
}

export default function Timeline({
    scenes,
    selectedSceneId,
    generatingSceneIds,
    onSelectScene,
}: TimelineProps) {
    const totalDuration = useMemo(() => {
        return scenes.reduce((total, scene) => total + scene.duration, 0);
    }, [scenes]);

    if (scenes.length === 0) {
        return (
            <div className="h-full flex items-center justify-center text-muted-foreground">
                <p className="text-sm">Add scenes to see the timeline</p>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col p-2 sm:p-3">
            {/* Timeline header */}
            <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>Timeline</span>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm">
                    <span className="text-muted-foreground">Total:</span>
                    <span className="font-medium">{formatDuration(totalDuration)}</span>
                </div>
            </div>

            {/* Timeline bars */}
            <div className="flex-1 flex items-center gap-0.5 sm:gap-1">
                {scenes.map((scene, index) => {
                    const widthPercent = (scene.duration / totalDuration) * 100;
                    const isSelected = scene.id === selectedSceneId;
                    const isGenerating = generatingSceneIds.includes(scene.id);

                    return (
                        <button
                            key={scene.id}
                            className={cn(
                                'relative h-full min-w-[32px] sm:min-w-[40px] rounded-lg transition-all duration-200 overflow-hidden group',
                                'flex flex-col items-center justify-center',
                                isSelected
                                    ? 'ring-2 ring-primary ring-offset-2 ring-offset-background shadow-md'
                                    : 'hover:ring-1 hover:ring-primary/50 hover:shadow-sm',
                                scene.status === 'completed'
                                    ? 'bg-gradient-to-br from-green-500/20 to-green-500/10'
                                    : scene.status === 'failed'
                                    ? 'bg-gradient-to-br from-red-500/20 to-red-500/10'
                                    : scene.status === 'generating'
                                    ? 'bg-gradient-to-br from-yellow-500/20 to-yellow-500/10'
                                    : 'bg-muted/50 hover:bg-muted'
                            )}
                            style={{ width: `${widthPercent}%` }}
                            onClick={() => onSelectScene(scene.id)}
                        >
                            {/* Scene number */}
                            <span className="text-[10px] sm:text-xs font-medium">
                                {index + 1}
                            </span>

                            {/* Duration */}
                            <span className="text-[8px] sm:text-[10px] text-muted-foreground">
                                {scene.duration}s
                            </span>

                            {/* Generating animation */}
                            {isGenerating && (
                                <div className="absolute inset-0 bg-yellow-500/20 animate-pulse" />
                            )}

                            {/* Play icon for completed scenes */}
                            {scene.status === 'completed' && scene.videoUrl && (
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 bg-black/30 backdrop-blur-sm">
                                    <Play className="h-3 w-3 sm:h-4 sm:w-4 text-white drop-shadow-md" />
                                </div>
                            )}

                            {/* Status indicator dot */}
                            <div
                                className={cn(
                                    'absolute top-0.5 right-0.5 sm:top-1 sm:right-1 w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full',
                                    scene.status === 'completed' && 'bg-green-500',
                                    scene.status === 'failed' && 'bg-red-500',
                                    scene.status === 'generating' && 'bg-yellow-500 animate-pulse',
                                    scene.status === 'draft' && 'bg-muted-foreground/30'
                                )}
                            />
                        </button>
                    );
                })}
            </div>

            {/* Time markers */}
            <div className="flex justify-between mt-1.5 sm:mt-2 text-[8px] sm:text-[10px] text-muted-foreground">
                <span>0:00</span>
                {totalDuration >= 10 && (
                    <span>{formatDuration(Math.floor(totalDuration / 2))}</span>
                )}
                <span>{formatDuration(totalDuration)}</span>
            </div>
        </div>
    );
}
