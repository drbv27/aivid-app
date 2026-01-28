'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth.store';

const PUBLIC_ROUTES = ['/login', '/register', '/'];

export default function AuthProvider({ children }: { children: React.ReactNode }) {
    const [mounted, setMounted] = useState(false);
    const pathname = usePathname();
    const router = useRouter();
    const { isAuthenticated } = useAuthStore();

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mounted) return;

        const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

        // If not authenticated and trying to access protected route
        if (!isAuthenticated && !isPublicRoute) {
            router.push('/login');
        }

        // If authenticated and trying to access login/register
        if (isAuthenticated && (pathname === '/login' || pathname === '/register')) {
            router.push('/projects');
        }
    }, [mounted, isAuthenticated, pathname, router]);

    if (!mounted) {
        return null;
    }

    // Show nothing while redirecting
    const isPublicRoute = PUBLIC_ROUTES.includes(pathname);
    if (!isAuthenticated && !isPublicRoute) {
        return null;
    }

    return <>{children}</>;
}
