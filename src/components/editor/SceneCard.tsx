'use client';

import { useState, useEffect, useRef, memo } from 'react';
import { Play, Pause, Loader2, RefreshCw, Image as ImageIcon, X, Film } from 'lucide-react';
import { useLazyLoad } from '@/hooks/use-intersection-observer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { Scene } from '@/types';

interface SceneCardProps {
    scene: Scene;
    isGenerating: boolean;
    progress: number;
    onUpdateScene: (data: { prompt?: string; duration?: number; referenceImage?: string }) => void;
    onGenerate: () => void;
}

const DURATION_OPTIONS = [4, 6, 8, 10];

function SceneCardComponent({
    scene,
    isGenerating,
    progress,
    onUpdateScene,
    onGenerate,
}: SceneCardProps) {
    const [prompt, setPrompt] = useState(scene.prompt);
    const [duration, setDuration] = useState(scene.duration);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isVideoLoading, setIsVideoLoading] = useState(true);
    const videoRef = useRef<HTMLVideoElement>(null);

    // Lazy loading - only load video when card is visible
    const { ref: lazyRef, shouldLoad } = useLazyLoad({ rootMargin: '200px' });

    // Sync with scene prop
    useEffect(() => {
        setPrompt(scene.prompt);
        setDuration(scene.duration);
    }, [scene.id, scene.prompt, scene.duration]);

    // Reset video loading state when video URL changes
    useEffect(() => {
        if (scene.videoUrl) {
            setIsVideoLoading(true);
        }
    }, [scene.videoUrl]);

    // Debounced save for prompt - show "Saving..." while typing and during save
    useEffect(() => {
        if (prompt === scene.prompt) {
            setIsSaving(false);
            return;
        }

        // Show saving indicator immediately when user starts typing
        setIsSaving(true);

        const timeout = setTimeout(() => {
            onUpdateScene({ prompt });
            // Keep showing "Saving..." for a bit longer after the API call
            setTimeout(() => setIsSaving(false), 800);
        }, 500);

        return () => clearTimeout(timeout);
    }, [prompt, scene.prompt, onUpdateScene]);

    const handleDurationChange = (newDuration: number) => {
        setDuration(newDuration);
        onUpdateScene({ duration: newDuration });
    };

    const togglePlayPause = () => {
        if (videoRef.current) {
            if (isPlaying) {
                videoRef.current.pause();
            } else {
                videoRef.current.play();
            }
            setIsPlaying(!isPlaying);
        }
    };

    const handleVideoEnded = () => {
        setIsPlaying(false);
    };

    const handleVideoLoaded = () => {
        setIsVideoLoading(false);
    };

    const getStatusBadge = () => {
        switch (scene.status) {
            case 'completed':
                return (
                    <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-green-500/15 text-green-600 dark:text-green-400 border border-green-500/30 shadow-sm">
                        Completed
                    </span>
                );
            case 'generating':
                return (
                    <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border border-yellow-500/30 shadow-sm animate-pulse">
                        Generating
                    </span>
                );
            case 'failed':
                return (
                    <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30 shadow-sm">
                        Failed
                    </span>
                );
            default:
                return (
                    <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-primary/10 text-primary border border-primary/20 shadow-sm">
                        Draft
                    </span>
                );
        }
    };

    return (
        <Card className={cn(
            "h-full flex flex-col max-w-3xl mx-auto transition-all duration-200 border-l-4",
            scene.status === 'completed' && "border-l-green-500",
            scene.status === 'generating' && "border-l-yellow-500",
            scene.status === 'failed' && "border-l-red-500",
            scene.status === 'draft' && "border-l-primary",
            !scene.status && "border-l-primary"
        )}>
            <CardHeader className="pb-2 sm:pb-4 px-3 sm:px-6">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-base sm:text-lg">Scene {scene.order + 1}</CardTitle>
                    <div className="flex items-center gap-2">
                        {isSaving && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground animate-pulse">
                                <Loader2 className="h-3 w-3 animate-spin" />
                                Saving...
                            </span>
                        )}
                        {getStatusBadge()}
                    </div>
                </div>
            </CardHeader>

            <CardContent className="flex-1 flex flex-col gap-3 sm:gap-4 px-3 sm:px-6">
                {/* Video Preview with Lazy Loading */}
                <div ref={lazyRef} className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                    {scene.videoUrl ? (
                        <>
                            {/* Show skeleton until video is loaded OR until lazy load triggers */}
                            {(isVideoLoading || !shouldLoad) && (
                                <div className="absolute inset-0 z-10">
                                    <Skeleton className="w-full h-full" />
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <Loader2 className="h-6 w-6 sm:h-8 sm:w-8 animate-spin text-primary" />
                                    </div>
                                </div>
                            )}
                            {/* Only render video element when visible (lazy load) */}
                            {shouldLoad && (
                                <video
                                    ref={videoRef}
                                    src={scene.videoUrl}
                                    className={cn(
                                        "w-full h-full object-cover transition-opacity",
                                        isVideoLoading ? "opacity-0" : "opacity-100"
                                    )}
                                    onLoadedData={handleVideoLoaded}
                                    onEnded={handleVideoEnded}
                                    loop={false}
                                    playsInline
                                    preload="metadata"
                                />
                            )}
                            <div className={cn(
                                "absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm opacity-0 hover:opacity-100 active:opacity-100 transition-all duration-200",
                                (isVideoLoading || !shouldLoad) && "hidden"
                            )}>
                                <Button
                                    variant="secondary"
                                    size="icon"
                                    className="h-10 w-10 sm:h-12 sm:w-12 rounded-full"
                                    onClick={togglePlayPause}
                                >
                                    {isPlaying ? (
                                        <Pause className="h-5 w-5 sm:h-6 sm:w-6" />
                                    ) : (
                                        <Play className="h-5 w-5 sm:h-6 sm:w-6 ml-0.5" />
                                    )}
                                </Button>
                            </div>
                        </>
                    ) : isGenerating ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-gradient-to-br from-primary/5 to-primary/10">
                            {/* Animated skeleton background */}
                            <div className="absolute inset-0 overflow-hidden">
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/10 to-transparent animate-shimmer"
                                     style={{ backgroundSize: '200% 100%' }} />
                            </div>
                            <div className="relative z-10 flex flex-col items-center">
                                <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                                    <Film className="h-6 w-6 sm:h-8 sm:w-8 text-primary animate-pulse" />
                                </div>
                                <p className="text-xs sm:text-sm font-medium text-foreground">Generating video...</p>
                                {progress > 0 && (
                                    <div className="mt-3 w-32 sm:w-40">
                                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-primary transition-all duration-300 ease-out"
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                        <p className="text-xs text-center mt-1.5 text-muted-foreground font-medium">
                                            {progress}%
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground p-4 border-2 border-dashed border-muted-foreground/20 rounded-lg m-1">
                            <ImageIcon className="h-8 w-8 sm:h-12 sm:w-12 mb-2 opacity-40" />
                            <p className="text-xs sm:text-sm text-center">No video generated yet</p>
                            <p className="text-[10px] sm:text-xs text-center mt-1 opacity-60">Write a prompt and click Generate</p>
                        </div>
                    )}
                </div>

                {/* Prompt */}
                <div className="space-y-1.5 sm:space-y-2">
                    <Label htmlFor="prompt" className="text-sm">Prompt</Label>
                    <textarea
                        id="prompt"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder="Describe what should happen in this scene..."
                        className={cn(
                            'w-full min-h-[80px] sm:min-h-[100px] px-3 py-2 rounded-md border bg-transparent',
                            'text-sm resize-none',
                            'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
                            'placeholder:text-muted-foreground'
                        )}
                        disabled={isGenerating}
                    />
                    <p className="text-[10px] sm:text-xs text-muted-foreground text-right">
                        {prompt.length} characters
                    </p>
                </div>

                {/* Duration */}
                <div className="space-y-1.5 sm:space-y-2">
                    <Label className="text-sm">Duration</Label>
                    <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                        {DURATION_OPTIONS.map((d) => (
                            <Button
                                key={d}
                                variant={duration === d ? 'default' : 'outline'}
                                size="sm"
                                className="h-8 sm:h-9 text-xs sm:text-sm"
                                onClick={() => handleDurationChange(d)}
                                disabled={isGenerating}
                            >
                                {d}s
                            </Button>
                        ))}
                    </div>
                </div>

                {/* Reference Image (optional) with native lazy loading */}
                {scene.referenceImage && (
                    <div className="space-y-1.5 sm:space-y-2">
                        <Label className="text-sm">Reference Image</Label>
                        <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-md overflow-hidden bg-muted">
                            <img
                                src={scene.referenceImage}
                                alt="Reference"
                                className="w-full h-full object-cover"
                                loading="lazy"
                                decoding="async"
                            />
                            <button
                                className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 p-0.5 sm:p-1 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
                                onClick={() => onUpdateScene({ referenceImage: undefined })}
                            >
                                <X className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-white" />
                            </button>
                        </div>
                    </div>
                )}

                {/* Generate Button */}
                <div className="mt-auto pt-2 sm:pt-4">
                    <Button
                        className="w-full h-10 sm:h-11"
                        onClick={onGenerate}
                        disabled={isGenerating || !prompt.trim()}
                    >
                        {isGenerating ? (
                            <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                <span className="text-sm">Generating...</span>
                            </>
                        ) : scene.videoUrl ? (
                            <>
                                <RefreshCw className="h-4 w-4 mr-2" />
                                <span className="text-sm">Regenerate</span>
                            </>
                        ) : (
                            <>
                                <Play className="h-4 w-4 mr-2" />
                                <span className="text-sm">Generate Video</span>
                            </>
                        )}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

// Memoize component to prevent unnecessary re-renders
// Only re-renders when scene data, generation state, or callbacks change
const SceneCard = memo(SceneCardComponent, (prevProps, nextProps) => {
    return (
        prevProps.scene.id === nextProps.scene.id &&
        prevProps.scene.prompt === nextProps.scene.prompt &&
        prevProps.scene.duration === nextProps.scene.duration &&
        prevProps.scene.status === nextProps.scene.status &&
        prevProps.scene.videoUrl === nextProps.scene.videoUrl &&
        prevProps.scene.referenceImage === nextProps.scene.referenceImage &&
        prevProps.isGenerating === nextProps.isGenerating &&
        prevProps.progress === nextProps.progress
    );
});

SceneCard.displayName = 'SceneCard';

export default SceneCard;
