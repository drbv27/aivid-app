'use client';

import { useAuthStore } from '@/stores/auth.store';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useRouter } from 'next/navigation';
import { Menu, Video, LogOut, User } from 'lucide-react';

interface HeaderProps {
    onMenuClick?: () => void;
    showMenuButton?: boolean;
}

export default function Header({ onMenuClick, showMenuButton = true }: HeaderProps) {
    const { user, logout } = useAuthStore();
    const router = useRouter();

    const handleLogout = () => {
        logout();
        router.push('/login');
    };

    return (
        <header className="h-14 md:h-16 border-b flex items-center justify-between px-4 md:px-6 bg-background sticky top-0 z-40">
            <div className="flex items-center gap-3">
                {/* Mobile menu button */}
                {showMenuButton && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="md:hidden"
                        onClick={onMenuClick}
                    >
                        <Menu className="h-5 w-5" />
                    </Button>
                )}

                {/* Logo */}
                <div className="flex items-center gap-2">
                    <Video className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                    <span className="font-bold text-lg md:text-xl">AIVid</span>
                </div>
            </div>

            <div className="flex items-center gap-2 md:gap-4">
                {/* User info - hidden on mobile */}
                <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
                    <User className="h-4 w-4" />
                    <span className="max-w-[150px] truncate">{user?.email}</span>
                </div>

                {/* Theme toggle */}
                <ThemeToggle />

                {/* Logout button */}
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                    className="gap-2"
                >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Logout</span>
                </Button>
            </div>
        </header>
    );
}
