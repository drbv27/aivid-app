'use client';

import { useState, useEffect } from 'react';
import { Download, FileVideo, FolderArchive, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { useExport } from '@/hooks/use-export';
import { Scene } from '@/types';

interface ExportDialogProps {
    isOpen: boolean;
    onClose: () => void;
    projectId: string;
    projectName: string;
    scenes: Scene[];
    selectedSceneId?: string | null;
}

type ExportMode = 'single' | 'all-zip' | 'all-individual';

export default function ExportDialog({
    isOpen,
    onClose,
    projectId,
    projectName,
    scenes,
    selectedSceneId,
}: ExportDialogProps) {
    const {
        isExporting,
        exportProgress,
        downloadScene,
        downloadProject,
        downloadAllScenesIndividually,
    } = useExport();

    const [exportMode, setExportMode] = useState<ExportMode>('all-zip');

    // Get completed scenes
    const completedScenes = scenes.filter(
        (scene) => scene.videoUrl && scene.status === 'completed'
    );
    const hasCompletedScenes = completedScenes.length > 0;

    // Get selected scene if it's completed
    const selectedScene = selectedSceneId
        ? completedScenes.find((s) => s.id === selectedSceneId)
        : null;

    // Calculate total duration
    const totalDuration = completedScenes.reduce((sum, scene) => sum + scene.duration, 0);

    // Reset mode when dialog opens
    useEffect(() => {
        if (isOpen) {
            setExportMode(selectedScene ? 'single' : 'all-zip');
        }
    }, [isOpen, selectedScene]);

    const handleExport = async () => {
        switch (exportMode) {
            case 'single':
                if (selectedScene) {
                    await downloadScene(selectedScene.id, `scene-${selectedScene.order + 1}.mp4`);
                }
                break;
            case 'all-zip':
                await downloadProject(projectId, projectName);
                break;
            case 'all-individual':
                await downloadAllScenesIndividually(projectId);
                break;
        }

        if (!isExporting) {
            onClose();
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Download className="h-5 w-5" />
                        Export Videos
                    </DialogTitle>
                    <DialogDescription>
                        Download your generated videos
                    </DialogDescription>
                </DialogHeader>

                {!hasCompletedScenes ? (
                    <div className="py-8 text-center">
                        <FileVideo className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                        <p className="text-sm text-muted-foreground">
                            No completed videos to export.
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                            Generate some videos first.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4 py-4">
                        {/* Export options */}
                        <div className="space-y-2">
                            {selectedScene && (
                                <button
                                    onClick={() => setExportMode('single')}
                                    className={`w-full p-3 rounded-lg border text-left transition-colors ${
                                        exportMode === 'single'
                                            ? 'border-primary bg-primary/5'
                                            : 'border-border hover:border-primary/50'
                                    }`}
                                    disabled={isExporting}
                                >
                                    <div className="flex items-center gap-3">
                                        <FileVideo className="h-5 w-5 text-primary flex-shrink-0" />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium">Current Scene</p>
                                            <p className="text-xs text-muted-foreground">
                                                Scene {selectedScene.order + 1} ({selectedScene.duration}s)
                                            </p>
                                        </div>
                                        {exportMode === 'single' && (
                                            <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                                        )}
                                    </div>
                                </button>
                            )}

                            <button
                                onClick={() => setExportMode('all-zip')}
                                className={`w-full p-3 rounded-lg border text-left transition-colors ${
                                    exportMode === 'all-zip'
                                        ? 'border-primary bg-primary/5'
                                        : 'border-border hover:border-primary/50'
                                }`}
                                disabled={isExporting}
                            >
                                <div className="flex items-center gap-3">
                                    <FolderArchive className="h-5 w-5 text-primary flex-shrink-0" />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium">All Scenes (ZIP)</p>
                                        <p className="text-xs text-muted-foreground">
                                            {completedScenes.length} scene{completedScenes.length !== 1 ? 's' : ''} • {totalDuration}s total
                                        </p>
                                    </div>
                                    {exportMode === 'all-zip' && (
                                        <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                                    )}
                                </div>
                            </button>

                            <button
                                onClick={() => setExportMode('all-individual')}
                                className={`w-full p-3 rounded-lg border text-left transition-colors ${
                                    exportMode === 'all-individual'
                                        ? 'border-primary bg-primary/5'
                                        : 'border-border hover:border-primary/50'
                                }`}
                                disabled={isExporting}
                            >
                                <div className="flex items-center gap-3">
                                    <Download className="h-5 w-5 text-primary flex-shrink-0" />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium">Download Separately</p>
                                        <p className="text-xs text-muted-foreground">
                                            Individual MP4 files
                                        </p>
                                    </div>
                                    {exportMode === 'all-individual' && (
                                        <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                                    )}
                                </div>
                            </button>
                        </div>

                        {/* Progress bar */}
                        {isExporting && (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">Exporting...</span>
                                    <span className="font-medium">{exportProgress}%</span>
                                </div>
                                <Progress value={exportProgress} className="h-2" />
                            </div>
                        )}
                    </div>
                )}

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isExporting}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleExport}
                        disabled={!hasCompletedScenes || isExporting}
                    >
                        {isExporting ? (
                            <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Exporting...
                            </>
                        ) : (
                            <>
                                <Download className="h-4 w-4 mr-2" />
                                Export
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
