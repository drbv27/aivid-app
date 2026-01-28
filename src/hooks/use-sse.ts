'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { useEditorStore } from '@/stores/editor.store';
import { toast } from '@/hooks/use-toast';

type SSEEventType =
    | 'connected'
    | 'heartbeat'
    | 'generation:started'
    | 'generation:progress'
    | 'generation:completed'
    | 'generation:failed';

interface SSEEventData {
    jobId?: string;
    sceneId?: string;
    progress?: number;
    videoUrl?: string;
    error?: string;
    message?: string;
}

export function useGenerationSSE() {
    const { accessToken, isAuthenticated } = useAuthStore();
    const { setGenerating, setProgress, updateScene, clearProgress, removeFromQueue, scenes } = useEditorStore();
    const abortControllerRef = useRef<AbortController | null>(null);
    const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const reconnectAttempts = useRef(0);
    const maxReconnectAttempts = 5;

    // Define event handler first
    const handleSSEEvent = useCallback((eventType: SSEEventType, dataString: string) => {
        try {
            const data: SSEEventData = JSON.parse(dataString);

            switch (eventType) {
                case 'connected':
                    console.log('[SSE] Connected:', data.message);
                    reconnectAttempts.current = 0; // Reset on successful connection
                    break;

                case 'heartbeat':
                    // Keep-alive, no action needed
                    break;

                case 'generation:started':
                    if (data.sceneId) {
                        setGenerating(data.sceneId, true);
                        setProgress(data.sceneId, 0);
                        updateScene(data.sceneId, { status: 'generating' });
                    }
                    break;

                case 'generation:progress':
                    if (data.sceneId && data.progress !== undefined) {
                        setProgress(data.sceneId, data.progress);
                    }
                    break;

                case 'generation:completed':
                    if (data.sceneId) {
                        setGenerating(data.sceneId, false);
                        removeFromQueue(data.sceneId);
                        clearProgress(data.sceneId);
                        updateScene(data.sceneId, {
                            status: 'completed',
                            videoUrl: data.videoUrl || null,
                        });
                        // Get scene order for toast message
                        const sceneIndex = scenes.findIndex(s => s.id === data.sceneId);
                        const sceneLabel = sceneIndex >= 0 ? `Scene ${sceneIndex + 1}` : 'Scene';
                        toast({
                            title: 'Video generated',
                            description: `${sceneLabel} video is ready to preview.`,
                        });
                    }
                    break;

                case 'generation:failed':
                    if (data.sceneId) {
                        setGenerating(data.sceneId, false);
                        removeFromQueue(data.sceneId);
                        clearProgress(data.sceneId);
                        updateScene(data.sceneId, { status: 'failed' });
                        const sceneIndex = scenes.findIndex(s => s.id === data.sceneId);
                        const sceneLabel = sceneIndex >= 0 ? `Scene ${sceneIndex + 1}` : 'Scene';
                        toast({
                            variant: 'destructive',
                            title: 'Generation failed',
                            description: data.error || `${sceneLabel} video generation failed.`,
                        });
                        console.error('[SSE] Generation failed:', data.error);
                    }
                    break;

                default:
                    console.log('[SSE] Unknown event:', eventType, data);
            }
        } catch {
            console.error('[SSE] Failed to parse event data:', dataString);
        }
    }, [setGenerating, setProgress, updateScene, clearProgress, removeFromQueue, scenes]);

    // Use ref to avoid stale closure in connectSSE
    const handleSSEEventRef = useRef(handleSSEEvent);
    handleSSEEventRef.current = handleSSEEvent;

    const connectSSE = useCallback(async () => {
        if (!accessToken || !isAuthenticated) return;

        // Clean up previous connection
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }

        const abortController = new AbortController();
        abortControllerRef.current = abortController;

        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        try {
            const response = await fetch(`${apiUrl}/events/generations`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Accept': 'text/event-stream',
                },
                signal: abortController.signal,
            });

            if (!response.ok) {
                throw new Error(`SSE connection failed: ${response.status}`);
            }

            const reader = response.body?.getReader();
            if (!reader) {
                throw new Error('No response body');
            }

            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();

                if (done) {
                    console.log('[SSE] Stream ended');
                    break;
                }

                buffer += decoder.decode(value, { stream: true });

                // Parse SSE messages from buffer
                const lines = buffer.split('\n');
                buffer = lines.pop() || ''; // Keep incomplete line in buffer

                let currentEvent = '';
                let currentData = '';

                for (const line of lines) {
                    if (line.startsWith('event:')) {
                        currentEvent = line.slice(6).trim();
                    } else if (line.startsWith('data:')) {
                        currentData = line.slice(5).trim();
                    } else if (line === '' && currentEvent && currentData) {
                        // End of message, process it
                        handleSSEEventRef.current(currentEvent as SSEEventType, currentData);
                        currentEvent = '';
                        currentData = '';
                    } else if (line.startsWith(':')) {
                        // Comment/heartbeat, ignore
                    }
                }
            }
        } catch (error) {
            if ((error as Error).name === 'AbortError') {
                console.log('[SSE] Connection aborted');
                return;
            }
            console.error('[SSE] Connection error:', error);

            // Reconnect with exponential backoff
            if (reconnectAttempts.current < maxReconnectAttempts) {
                const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
                reconnectAttempts.current++;

                console.log(`[SSE] Reconnecting in ${delay}ms (attempt ${reconnectAttempts.current}/${maxReconnectAttempts})`);

                reconnectTimeoutRef.current = setTimeout(() => {
                    connectSSE();
                }, delay);
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Connection lost',
                    description: 'Real-time updates unavailable. Refresh the page to reconnect.',
                });
            }
        }
    }, [accessToken, isAuthenticated]);

    useEffect(() => {
        if (isAuthenticated && accessToken) {
            connectSSE();
        }

        return () => {
            // Cleanup on unmount
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
            }
        };
    }, [isAuthenticated, accessToken, connectSSE]);

    // Return disconnect function for manual control if needed
    const disconnect = useCallback(() => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
        }
    }, []);

    const reconnect = useCallback(() => {
        reconnectAttempts.current = 0;
        connectSSE();
    }, [connectSSE]);

    return { disconnect, reconnect };
}
