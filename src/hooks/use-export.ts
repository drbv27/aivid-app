'use client';

import { useState, useCallback } from 'react';
import api from '@/lib/api';
import { AxiosProgressEvent, AxiosError } from 'axios';
import { useToast } from '@/hooks/use-toast';

interface ApiErrorResponse {
    message?: string;
}

function getErrorMessage(error: unknown): string {
    if (error instanceof AxiosError && error.response?.data) {
        const data = error.response.data as ApiErrorResponse;
        return data.message || 'An error occurred';
    }
    if (error instanceof Error) {
        return error.message;
    }
    return 'An error occurred';
}

interface SceneExportInfo {
    sceneId: string;
    projectId: string;
    order: number;
    videoUrl: string;
    duration: number;
    filename: string;
}

interface ProjectExportInfo {
    projectName: string;
    totalScenes: number;
    totalDuration: number;
    scenes: {
        id: string;
        order: number;
        filename: string;
        videoUrl: string;
        duration: number;
    }[];
}

interface ProjectDownloadUrls {
    projectName: string;
    totalScenes: number;
    totalDuration: number;
    downloads: {
        filename: string;
        url: string;
        duration: number;
        order: number;
    }[];
}

export function useExport() {
    const { toast } = useToast();
    const [isExporting, setIsExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);

    /**
     * Get scene export info
     */
    const getSceneInfo = useCallback(async (sceneId: string): Promise<SceneExportInfo | null> => {
        try {
            const response = await api.get(`/exports/scene/${sceneId}/info`);
            return response.data.data;
        } catch (error: unknown) {
            toast({
                title: 'Error',
                description: getErrorMessage(error),
                variant: 'destructive',
            });
            return null;
        }
    }, [toast]);

    /**
     * Download a single scene video
     */
    const downloadScene = useCallback(async (sceneId: string, filename?: string) => {
        setIsExporting(true);
        setExportProgress(0);

        try {
            const response = await api.get(`/exports/scene/${sceneId}`, {
                responseType: 'blob',
                onDownloadProgress: (progressEvent: AxiosProgressEvent) => {
                    if (progressEvent.total) {
                        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                        setExportProgress(progress);
                    }
                },
            });

            // Create download link
            const blob = new Blob([response.data], { type: 'video/mp4' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename || `scene-${sceneId}.mp4`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            toast({
                title: 'Download Complete',
                description: 'Scene video downloaded successfully',
            });
        } catch (error: unknown) {
            toast({
                title: 'Download Failed',
                description: getErrorMessage(error),
                variant: 'destructive',
            });
        } finally {
            setIsExporting(false);
            setExportProgress(0);
        }
    }, [toast]);

    /**
     * Get project export info
     */
    const getProjectInfo = useCallback(async (projectId: string): Promise<ProjectExportInfo | null> => {
        try {
            const response = await api.get(`/exports/project/${projectId}/info`);
            return response.data.data;
        } catch (error: unknown) {
            toast({
                title: 'Error',
                description: getErrorMessage(error),
                variant: 'destructive',
            });
            return null;
        }
    }, [toast]);

    /**
     * Download entire project as ZIP
     */
    const downloadProject = useCallback(async (projectId: string, projectName?: string) => {
        setIsExporting(true);
        setExportProgress(0);

        try {
            const response = await api.get(`/exports/project/${projectId}`, {
                responseType: 'blob',
                onDownloadProgress: (progressEvent: AxiosProgressEvent) => {
                    if (progressEvent.total) {
                        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                        setExportProgress(progress);
                    }
                },
            });

            // Create download link
            const blob = new Blob([response.data], { type: 'application/zip' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            const sanitizedName = (projectName || 'project')
                .replace(/[^a-zA-Z0-9-_]/g, '_')
                .substring(0, 50);
            link.download = `${sanitizedName}-export.zip`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            toast({
                title: 'Download Complete',
                description: 'Project exported successfully',
            });
        } catch (error: unknown) {
            toast({
                title: 'Export Failed',
                description: getErrorMessage(error),
                variant: 'destructive',
            });
        } finally {
            setIsExporting(false);
            setExportProgress(0);
        }
    }, [toast]);

    /**
     * Get direct download URLs for all scenes
     */
    const getDownloadUrls = useCallback(async (projectId: string): Promise<ProjectDownloadUrls | null> => {
        try {
            const response = await api.get(`/exports/project/${projectId}/urls`);
            return response.data.data;
        } catch (error: unknown) {
            toast({
                title: 'Error',
                description: getErrorMessage(error),
                variant: 'destructive',
            });
            return null;
        }
    }, [toast]);

    /**
     * Download individual scenes one by one
     */
    const downloadAllScenesIndividually = useCallback(async (projectId: string) => {
        setIsExporting(true);
        setExportProgress(0);

        try {
            const urls = await getDownloadUrls(projectId);
            if (!urls) return;

            const total = urls.downloads.length;

            for (let i = 0; i < urls.downloads.length; i++) {
                const download = urls.downloads[i];
                setExportProgress(Math.round(((i + 1) / total) * 100));

                // Open each URL in a new tab or use anchor download
                const link = document.createElement('a');
                link.href = download.url;
                link.download = download.filename;
                link.target = '_blank';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                // Small delay between downloads
                if (i < urls.downloads.length - 1) {
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            }

            toast({
                title: 'Downloads Started',
                description: `${total} scene(s) are being downloaded`,
            });
        } catch {
            toast({
                title: 'Download Failed',
                description: 'Failed to download scenes',
                variant: 'destructive',
            });
        } finally {
            setIsExporting(false);
            setExportProgress(0);
        }
    }, [getDownloadUrls, toast]);

    return {
        isExporting,
        exportProgress,
        getSceneInfo,
        downloadScene,
        getProjectInfo,
        downloadProject,
        getDownloadUrls,
        downloadAllScenesIndividually,
    };
}
