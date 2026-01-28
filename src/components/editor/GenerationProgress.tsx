'use client';

import { useState } from 'react';
import { X, ChevronDown, ChevronUp, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Scene } from '@/types';

interface GenerationProgressProps {
    scenes: Scene[];
    generatingSceneIds: string[];
    generationProgress: Record<string, number>;
    onCancelGeneration?: (sceneId: string) => void;
    onDismiss?: () => void;
}

export default function GenerationProgress({
    scenes,
    generatingSceneIds,
    generationProgress,
    onCancelGeneration,
    onDismiss,
}: GenerationProgressProps) {
    const [isCollapsed, setIsCollapsed] = useState(false);

    // Filter scenes that are generating or recently completed/failed
    const activeScenes = scenes.filter(
        (scene) =>
            generatingSceneIds.includes(scene.id) ||
            scene.status === 'generating'
    );

    const completedCount = scenes.filter((s) => s.status === 'completed').length;
    const failedCount = scenes.filter((s) => s.status === 'failed').length;
    const generatingCount = generatingSceneIds.length;

    if (generatingCount === 0 && activeScenes.length === 0) {
        return null;
    }

    return (
        <Card className="fixed bottom-2 right-2 sm:bottom-4 sm:right-4 w-[calc(100%-1rem)] sm:w-80 max-w-sm shadow-lg z-50 overflow-hidden">
            <CardHeader className="p-2 sm:p-3 pb-1 sm:pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2">
                        {generatingCount > 0 ? (
                            <>
                                <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin text-primary" />
                                <span>Generating {generatingCount} scene{generatingCount !== 1 ? 's' : ''}</span>
                            </>
                        ) : (
                            <>
                                <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-green-500" />
                                <span>Complete</span>
                            </>
                        )}
                    </CardTitle>
                    <div className="flex items-center gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => setIsCollapsed(!isCollapsed)}
                        >
                            {isCollapsed ? (
                                <ChevronUp className="h-4 w-4" />
                            ) : (
                                <ChevronDown className="h-4 w-4" />
                            )}
                        </Button>
                        {onDismiss && generatingCount === 0 && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={onDismiss}
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                </div>

                {/* Summary stats */}
                <div className="flex flex-wrap gap-2 sm:gap-3 text-[10px] sm:text-xs text-muted-foreground mt-1">
                    {completedCount > 0 && (
                        <span className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-green-500" />
                            {completedCount} done
                        </span>
                    )}
                    {failedCount > 0 && (
                        <span className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-red-500" />
                            {failedCount} failed
                        </span>
                    )}
                    {generatingCount > 0 && (
                        <span className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-yellow-500 animate-pulse" />
                            {generatingCount} in progress
                        </span>
                    )}
                </div>
            </CardHeader>

            {!isCollapsed && (
                <CardContent className="p-2 sm:p-3 pt-0 max-h-48 sm:max-h-64 overflow-y-auto">
                    <div className="space-y-2">
                        {scenes
                            .filter(
                                (scene) =>
                                    generatingSceneIds.includes(scene.id) ||
                                    scene.status === 'completed' ||
                                    scene.status === 'failed'
                            )
                            .slice(-5) // Show last 5
                            .map((scene) => {
                                const isGenerating = generatingSceneIds.includes(scene.id);
                                const progress = generationProgress[scene.id] || 0;

                                return (
                                    <div
                                        key={scene.id}
                                        className="flex items-center gap-2 p-2 rounded-md bg-muted/50"
                                    >
                                        {/* Status icon */}
                                        {isGenerating ? (
                                            <Loader2 className="h-4 w-4 animate-spin text-primary flex-shrink-0" />
                                        ) : scene.status === 'completed' ? (
                                            <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                                        ) : scene.status === 'failed' ? (
                                            <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                                        ) : null}

                                        {/* Scene info */}
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-medium truncate">
                                                Scene {scene.order + 1}
                                            </p>
                                            {isGenerating && (
                                                <div className="mt-1">
                                                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-primary transition-all duration-300"
                                                            style={{ width: `${progress}%` }}
                                                        />
                                                    </div>
                                                    <p className="text-[10px] text-muted-foreground mt-0.5">
                                                        {progress}%
                                                    </p>
                                                </div>
                                            )}
                                            {scene.status === 'failed' && (
                                                <p className="text-[10px] text-red-500 truncate">
                                                    Generation failed
                                                </p>
                                            )}
                                        </div>

                                        {/* Cancel button */}
                                        {isGenerating && onCancelGeneration && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-6 w-6 flex-shrink-0"
                                                onClick={() => onCancelGeneration(scene.id)}
                                            >
                                                <X className="h-3 w-3" />
                                            </Button>
                                        )}
                                    </div>
                                );
                            })}
                    </div>
                </CardContent>
            )}

            {/* Overall progress bar */}
            {generatingCount > 0 && (
                <div className="h-1 bg-muted">
                    <div
                        className="h-full bg-primary transition-all duration-300"
                        style={{
                            width: `${
                                Object.values(generationProgress).reduce((a, b) => a + b, 0) /
                                Math.max(generatingCount, 1)
                            }%`,
                        }}
                    />
                </div>
            )}
        </Card>
    );
}
