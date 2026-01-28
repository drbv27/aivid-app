import { useQuery, useMutation } from '@tanstack/react-query';
import api from '@/lib/api';
import { AIProvider, DistributePromptResponse } from '@/types';
import { toast } from '@/hooks/use-toast';
import { AxiosError } from 'axios';

interface DistributePromptData {
    masterPrompt: string;
    sceneCount: number;
    provider: 'openai' | 'anthropic' | 'mock';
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

export function useAI() {
    const { data: providers, isLoading: providersLoading, error: providersError } = useQuery({
        queryKey: ['ai-providers'],
        queryFn: async () => {
            const res = await api.get('/ai/providers');
            return res.data.data as AIProvider[];
        },
    });

    const distributePrompt = useMutation({
        mutationFn: async (data: DistributePromptData) => {
            const res = await api.post('/ai/distribute-prompt', data);
            return res.data.data as DistributePromptResponse;
        },
        onSuccess: (data) => {
            toast({
                title: 'Prompts generated',
                description: `${data.scenes.length} scene prompts have been created.`,
            });
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Failed to generate prompts',
                description: getErrorMessage(error),
            });
        },
    });

    return {
        providers: providers ?? [],
        providersLoading,
        providersError,
        distributePrompt,
    };
}
