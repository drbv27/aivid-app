import { useQuery, useMutation } from '@tanstack/react-query';
import api from '@/lib/api';
import { Generation } from '@/types';
import { toast } from '@/hooks/use-toast';
import { AxiosError } from 'axios';

interface GenerateResponse {
    jobId: string;
    status: string;
}

interface BatchGenerateResponse {
    jobs: Array<{
        jobId: string;
        sceneId: string;
        status: string;
    }>;
}

interface GenerationStatus {
    id: string;
    status: 'queued' | 'processing' | 'succeeded' | 'failed';
    progress: number;
    error?: string;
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

export function useGeneration() {
    const generate = useMutation({
        mutationFn: async (sceneId: string) => {
            const res = await api.post('/generations', { sceneId });
            return res.data.data as GenerateResponse;
        },
        onSuccess: () => {
            toast({
                title: 'Generation started',
                description: 'Your video is being generated. This may take a few moments.',
            });
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Failed to start generation',
                description: getErrorMessage(error),
            });
        },
    });

    const generateBatch = useMutation({
        mutationFn: async ({ projectId, sceneIds }: { projectId: string; sceneIds?: string[] }) => {
            const res = await api.post('/generations/batch', { projectId, sceneIds });
            return res.data.data as BatchGenerateResponse;
        },
        onSuccess: (data) => {
            const count = data.jobs.length;
            toast({
                title: 'Batch generation started',
                description: `${count} video${count > 1 ? 's are' : ' is'} being generated.`,
            });
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Failed to start batch generation',
                description: getErrorMessage(error),
            });
        },
    });

    const cancelGeneration = useMutation({
        mutationFn: async (jobId: string) => {
            await api.delete(`/generations/${jobId}`);
            return jobId;
        },
        onSuccess: () => {
            toast({
                title: 'Generation cancelled',
                description: 'The video generation has been cancelled.',
            });
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Failed to cancel generation',
                description: getErrorMessage(error),
            });
        },
    });

    return {
        generate,
        generateBatch,
        cancelGeneration,
    };
}

export function useGenerationStatus(jobId: string | null) {
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['generation-status', jobId],
        queryFn: async () => {
            const res = await api.get(`/generations/${jobId}/status`);
            return res.data.data as GenerationStatus;
        },
        enabled: !!jobId,
        refetchInterval: (query) => {
            const status = query.state.data?.status;
            if (status === 'succeeded' || status === 'failed') {
                return false;
            }
            return 2000; // Poll every 2 seconds while processing
        },
    });

    return {
        status: data,
        isLoading,
        error,
        refetch,
    };
}

export function useSceneGenerations(sceneId: string) {
    const { data, isLoading, error } = useQuery({
        queryKey: ['scene-generations', sceneId],
        queryFn: async () => {
            const res = await api.get(`/scenes/${sceneId}/generations`);
            return res.data.data as Generation[];
        },
        enabled: !!sceneId,
    });

    return {
        generations: data ?? [],
        isLoading,
        error,
    };
}
