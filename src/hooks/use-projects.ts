import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Project } from '@/types';
import { toast } from '@/hooks/use-toast';
import { AxiosError } from 'axios';

interface CreateProjectData {
    name: string;
    description?: string;
}

interface UpdateProjectData {
    name?: string;
    description?: string;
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

export function useProjects() {
    const queryClient = useQueryClient();

    const { data, isLoading, error } = useQuery({
        queryKey: ['projects'],
        queryFn: async () => {
            const res = await api.get('/projects');
            return res.data.data as Project[];
        },
    });

    const createProject = useMutation({
        mutationFn: async (data: CreateProjectData) => {
            const res = await api.post('/projects', data);
            return res.data.data as Project;
        },
        onSuccess: (project) => {
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            toast({
                title: 'Project created',
                description: `"${project.name}" has been created successfully.`,
            });
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Failed to create project',
                description: getErrorMessage(error),
            });
        },
    });

    const deleteProject = useMutation({
        mutationFn: async (projectId: string) => {
            await api.delete(`/projects/${projectId}`);
            return projectId;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            toast({
                title: 'Project deleted',
                description: 'The project has been deleted successfully.',
            });
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Failed to delete project',
                description: getErrorMessage(error),
            });
        },
    });

    return {
        projects: data ?? [],
        isLoading,
        error,
        createProject,
        deleteProject,
    };
}

export function useProject(projectId: string) {
    const queryClient = useQueryClient();

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ['project', projectId],
        queryFn: async () => {
            const res = await api.get(`/projects/${projectId}`);
            return res.data.data as Project;
        },
        enabled: !!projectId,
    });

    const updateProject = useMutation({
        mutationFn: async (updateData: UpdateProjectData) => {
            const res = await api.patch(`/projects/${projectId}`, updateData);
            return res.data.data as Project;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['project', projectId] });
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            toast({
                title: 'Project updated',
                description: 'Changes saved successfully.',
            });
        },
        onError: (error) => {
            toast({
                variant: 'destructive',
                title: 'Failed to update project',
                description: getErrorMessage(error),
            });
        },
    });

    return {
        project: data,
        isLoading,
        error,
        refetch,
        updateProject,
    };
}
