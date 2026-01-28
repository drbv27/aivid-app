'use client';

import { QueryClient, QueryClientProvider, QueryCache, MutationCache } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { AxiosError } from 'axios';

// Helper to extract error message from various error types
function getErrorMessage(error: unknown): string {
    if (error instanceof AxiosError) {
        // API error with response
        if (error.response?.data?.error) {
            return error.response.data.error;
        }
        if (error.response?.data?.message) {
            return error.response.data.message;
        }
        // Network error
        if (error.code === 'ERR_NETWORK') {
            return 'Network error. Please check your connection.';
        }
        if (error.code === 'ECONNABORTED') {
            return 'Request timed out. Please try again.';
        }
    }
    if (error instanceof Error) {
        return error.message;
    }
    return 'An unexpected error occurred';
}

export default function QueryProvider({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(() => new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 60 * 1000, // 1 minute
                retry: (failureCount, error) => {
                    // Don't retry on 4xx errors (client errors)
                    if (error instanceof AxiosError) {
                        const status = error.response?.status;
                        if (status && status >= 400 && status < 500) {
                            return false;
                        }
                    }
                    // Retry up to 3 times for other errors
                    return failureCount < 3;
                },
                retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
            },
            mutations: {
                retry: false, // Don't auto-retry mutations
            },
        },
        queryCache: new QueryCache({
            onError: (error, query) => {
                // Only show toast for queries that have already been fetched (background refetch errors)
                if (query.state.data !== undefined) {
                    toast({
                        variant: 'destructive',
                        title: 'Error updating data',
                        description: getErrorMessage(error),
                    });
                }
            },
        }),
        mutationCache: new MutationCache({
            onError: (error) => {
                // Global error handler for mutations
                // Individual mutations can override this with their own onError
                console.error('Mutation error:', error);
            },
        }),
    }));

    return (
        <QueryClientProvider client={queryClient}>
            {children}
        </QueryClientProvider>
    );
}
