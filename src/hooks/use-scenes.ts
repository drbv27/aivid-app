import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Scene } from '@/types';
import { toast } from '@/hooks/use-toast';
import { AxiosError } from 'axios';

interface CreateSceneData {
    prompt: string;
    duration?: number;
    referenceImage?: string;
    settings?: Record<string, unknown>;
}

interface UpdateSceneData {
    prompt?: string;
    duration?: number;
    referenceImage?: string;
    settings?: Record<string, unknown>;
}

function getErrorMessage(error: unknown): string {
    if (error instanceof AxiosError) {
        return error.response?.data?.error || error.response?.data?.message || error.message;
    }
    if (error instanceof Error) {
        return error.message;
    }
    return 'An unexpected error occurred';
}

export function useScenes(projectId: string) {
    const queryClient = useQueryClient();

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['scenes', projectId],
        queryFn: async () => {
            const res = await api.get(`/projects/${projectId}/scenes`);
            return res.data.data as Scene[];
        },
        enabled: !!projectId,
    });

    const createScene = useMutation({
        mutationFn: async (sceneData: CreateSceneData) => {
            const res = await api.post(`/projects/${projectId}/scenes`, sceneData);
            return res.data.data as Scene;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['scenes', projectId] });
            toast({
                title: 'Scene added',
                description: 'New scene has been added to your project.',
            });
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Failed to add scene',
                description: getErrorMessage(error),
            });
        },
    });

    const createBatchScenes = useMutation({
        mutationFn: async (scenesData: CreateSceneData[]) => {
            const results: Scene[] = [];
            for (const sceneData of scenesData) {
                const res = await api.post(`/projects/${projectId}/scenes`, sceneData);
                results.push(res.data.data as Scene);
            }
            return results;
        },
        onSuccess: (scenes) => {
            queryClient.invalidateQueries({ queryKey: ['scenes', projectId] });
            toast({
                title: 'Scenes created',
                description: `${scenes.length} scenes have been added to your project.`,
            });
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Failed to create scenes',
                description: getErrorMessage(error),
            });
        },
    });

    const updateScene = useMutation({
        mutationFn: async ({ sceneId, data }: { sceneId: string; data: UpdateSceneData }) => {
            const res = await api.patch(`/scenes/${sceneId}`, data);
            return res.data.data as Scene;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['scenes', projectId] });
            // Silent success - no toast for scene updates (happens frequently with debounce)
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Failed to update scene',
                description: getErrorMessage(error),
            });
        },
    });

    const deleteScene = useMutation({
        mutationFn: async (sceneId: string) => {
            await api.delete(`/scenes/${sceneId}`);
            return sceneId;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['scenes', projectId] });
            toast({
                title: 'Scene deleted',
                description: 'The scene has been removed from your project.',
            });
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Failed to delete scene',
                description: getErrorMessage(error),
            });
        },
    });

    const reorderScenes = useMutation({
        mutationFn: async (sceneIds: string[]) => {
            const res = await api.patch('/scenes/reorder', { projectId, sceneIds });
            return res.data.data as Scene[];
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['scenes', projectId] });
            // Silent success - reordering is a visual operation
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Failed to reorder scenes',
                description: getErrorMessage(error),
            });
        },
    });

    return {
        scenes: data ?? [],
        isLoading,
        error,
        refetch,
        createScene,
        createBatchScenes,
        updateScene,
        deleteScene,
        reorderScenes,
    };
}
