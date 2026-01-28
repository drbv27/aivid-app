import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// Skeleton for scene thumbnails in FilmStrip
export function SceneThumbnailSkeleton() {
    return (
        <div className="flex items-center gap-2 p-2 rounded-lg border bg-card">
            <Skeleton className="w-12 h-9 sm:w-16 sm:h-12 rounded flex-shrink-0" />
            <div className="flex-1 min-w-0">
                <Skeleton className="h-3 w-12 mb-1" />
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-2 w-3/4 mt-1" />
            </div>
        </div>
    );
}

// Skeleton for FilmStrip sidebar
export function FilmStripSkeleton({ count = 4 }: { count?: number }) {
    return (
        <div className="p-2 space-y-2">
            <div className="flex items-center justify-between mb-2">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-8 w-8 rounded" />
            </div>
            {Array.from({ length: count }).map((_, i) => (
                <SceneThumbnailSkeleton key={i} />
            ))}
        </div>
    );
}

// Skeleton for the main SceneCard editor
export function SceneCardSkeleton() {
    return (
        <Card className="max-w-3xl mx-auto">
            <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                    <Skeleton className="h-5 w-24" />
                    <div className="flex gap-2">
                        <Skeleton className="h-8 w-20" />
                        <Skeleton className="h-8 w-24" />
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Video preview placeholder */}
                <Skeleton className="w-full aspect-video rounded-lg" />

                {/* Prompt textarea */}
                <div className="space-y-2">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-24 w-full rounded-md" />
                </div>

                {/* Duration slider */}
                <div className="space-y-2">
                    <div className="flex justify-between">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-4 w-12" />
                    </div>
                    <Skeleton className="h-2 w-full rounded-full" />
                </div>

                {/* Action buttons */}
                <div className="flex gap-2 pt-2">
                    <Skeleton className="h-10 flex-1" />
                    <Skeleton className="h-10 w-10" />
                </div>
            </CardContent>
        </Card>
    );
}

// Skeleton for video preview area
export function VideoPreviewSkeleton() {
    return (
        <div className="relative w-full aspect-video bg-muted rounded-lg overflow-hidden">
            <Skeleton className="absolute inset-0" />
            <div className="absolute inset-0 flex items-center justify-center">
                <Skeleton className="h-12 w-12 rounded-full" />
            </div>
        </div>
    );
}
