'use client';

import { useState, useEffect, useRef, MutableRefObject } from 'react';

interface UseIntersectionObserverOptions {
    threshold?: number | number[];
    root?: Element | null;
    rootMargin?: string;
    freezeOnceVisible?: boolean;
}

interface UseIntersectionObserverReturn<T extends HTMLElement = HTMLDivElement> {
    ref: MutableRefObject<T | null>;
    isVisible: boolean;
    entry: IntersectionObserverEntry | null;
}

/**
 * Hook to detect when an element is visible in the viewport
 * Uses Intersection Observer API for performance
 */
export function useIntersectionObserver<T extends HTMLElement = HTMLDivElement>({
    threshold = 0,
    root = null,
    rootMargin = '50px', // Pre-load slightly before visible
    freezeOnceVisible = true,
}: UseIntersectionObserverOptions = {}): UseIntersectionObserverReturn<T> {
    const ref = useRef<T | null>(null);
    const [entry, setEntry] = useState<IntersectionObserverEntry | null>(null);
    const [isVisible, setIsVisible] = useState(false);

    const frozen = freezeOnceVisible && isVisible;

    useEffect(() => {
        const node = ref.current;

        // Check for browser support
        if (!node || typeof IntersectionObserver === 'undefined') {
            // Fallback: treat as visible if no support
            setIsVisible(true);
            return;
        }

        // Don't observe if frozen
        if (frozen) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                setEntry(entry);
                setIsVisible(entry.isIntersecting);
            },
            { threshold, root, rootMargin }
        );

        observer.observe(node);

        return () => {
            observer.disconnect();
        };
    }, [threshold, root, rootMargin, frozen]);

    return { ref, isVisible, entry };
}

/**
 * Simplified hook that returns just visibility state
 * Useful for lazy loading images/videos
 */
export function useLazyLoad<T extends HTMLElement = HTMLDivElement>(
    options?: UseIntersectionObserverOptions
) {
    const { ref, isVisible } = useIntersectionObserver<T>({
        freezeOnceVisible: true,
        rootMargin: '100px', // Pre-load 100px before visible
        ...options,
    });

    return { ref, shouldLoad: isVisible };
}
