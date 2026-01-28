import { Skeleton } from "@/components/ui/skeleton";
import { FilmStripSkeleton, SceneCardSkeleton } from "./SceneSkeleton";

export function EditorSkeleton() {
    return (
        <div className="h-screen flex flex-col overflow-hidden">
            {/* Header skeleton */}
            <header className="h-12 md:h-14 border-b flex items-center justify-between px-2 sm:px-4 flex-shrink-0 bg-background">
                <div className="flex items-center gap-2 sm:gap-4">
                    <Skeleton className="h-8 w-8 sm:h-9 sm:w-9 rounded" />
                    <Skeleton className="h-8 w-8 sm:h-9 sm:w-9 rounded md:hidden" />
                    <div>
                        <Skeleton className="h-5 w-32 sm:w-48" />
                        <Skeleton className="h-3 w-24 sm:w-32 mt-1 hidden sm:block" />
                    </div>
                </div>
                <div className="flex gap-1 sm:gap-2">
                    <Skeleton className="h-8 w-8 sm:w-28 rounded" />
                    <Skeleton className="h-8 w-8 sm:w-28 rounded" />
                </div>
            </header>

            {/* Main content skeleton */}
            <div className="flex-1 flex min-h-0">
                {/* Sidebar skeleton - hidden on mobile */}
                <aside className="hidden md:block w-64 lg:w-72 border-r bg-background flex-shrink-0">
                    <FilmStripSkeleton count={4} />
                </aside>

                {/* Main editor skeleton */}
                <main className="flex-1 p-2 sm:p-4 overflow-y-auto">
                    <SceneCardSkeleton />
                </main>
            </div>

            {/* Timeline skeleton - hidden on mobile */}
            <footer className="h-20 md:h-24 border-t flex-shrink-0 hidden sm:block">
                <TimelineSkeleton />
            </footer>
        </div>
    );
}

function TimelineSkeleton() {
    return (
        <div className="h-full p-2 sm:p-4">
            <div className="flex items-center gap-2 mb-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-12" />
            </div>
            <div className="flex gap-1 h-8">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton
                        key={i}
                        className="h-full rounded"
                        style={{ width: `${20 + Math.random() * 10}%` }}
                    />
                ))}
            </div>
        </div>
    );
}
