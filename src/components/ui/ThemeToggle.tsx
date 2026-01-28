'use client';

import * as React from 'react';
import { Moon, Sun, Monitor } from 'lucide-react';
import { useTheme } from 'next-themes';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function ThemeToggle() {
    const { theme, setTheme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = React.useState(false);

    // Avoid hydration mismatch
    React.useEffect(() => {
        setMounted(true);
    }, []);

    const cycleTheme = () => {
        if (theme === 'light') {
            setTheme('dark');
        } else if (theme === 'dark') {
            setTheme('system');
        } else {
            setTheme('light');
        }
    };

    if (!mounted) {
        return (
            <Button variant="ghost" size="icon" className="h-9 w-9">
                <Sun className="h-4 w-4" />
                <span className="sr-only">Toggle theme</span>
            </Button>
        );
    }

    return (
        <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 relative"
            onClick={cycleTheme}
            title={`Current: ${theme} (click to change)`}
        >
            {/* Sun icon - visible in light mode */}
            <Sun className={cn(
                "h-4 w-4 absolute transition-all duration-300",
                theme === 'light' ? "rotate-0 scale-100 opacity-100" : "rotate-90 scale-0 opacity-0"
            )} />

            {/* Moon icon - visible in dark mode */}
            <Moon className={cn(
                "h-4 w-4 absolute transition-all duration-300",
                theme === 'dark' ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
            )} />

            {/* Monitor icon - visible in system mode */}
            <Monitor className={cn(
                "h-4 w-4 absolute transition-all duration-300",
                theme === 'system' ? "rotate-0 scale-100 opacity-100" : "rotate-90 scale-0 opacity-0"
            )} />

            <span className="sr-only">Toggle theme (current: {theme})</span>
        </Button>
    );
}
