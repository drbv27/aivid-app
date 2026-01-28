export interface User {
    id: string;
    email: string;
    name?: string;
    createdAt: string;
}

export interface AuthResponse {
    user: User;
    accessToken: string;
    refreshToken: string;
}

export interface ApiError {
    message: string;
    statusCode: number;
}

export interface Project {
    id: string;
    userId: string;
    name: string;
    description: string | null;
    settings: Record<string, unknown>;
    createdAt: string;
    updatedAt: string;
}

export interface Scene {
    id: string;
    projectId: string;
    order: number;
    prompt: string;
    duration: number;
    status: 'draft' | 'generating' | 'completed' | 'failed';
    videoUrl: string | null;
    thumbnailUrl: string | null;
    referenceImage: string | null;
    settings: Record<string, unknown>;
    createdAt: string;
    updatedAt: string;
}

export interface Generation {
    id: string;
    sceneId: string;
    provider: string;
    providerId: string | null;
    status: 'queued' | 'processing' | 'succeeded' | 'failed';
    progress: number;
    error: string | null;
    metadata: Record<string, unknown>;
    createdAt: string;
    updatedAt: string;
}

export interface AIProvider {
    id: string;
    name: string;
    available: boolean;
}

export interface ScenePrompt {
    order: number;
    prompt: string;
}

export interface DistributePromptResponse {
    scenes: ScenePrompt[];
    tokensUsed: number;
}
