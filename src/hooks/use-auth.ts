import { useAuthStore } from '@/stores/auth.store';
import { useMutation } from '@tanstack/react-query';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';
import { AuthResponse } from '@/types';

interface LoginData {
    email: string;
    password: string;
}

interface RegisterData {
    email: string;
    password: string;
    name?: string;
}

export function useAuth() {
    const router = useRouter();
    const { setAuth, logout: storeLogout, user, isAuthenticated } = useAuthStore();

    const loginMutation = useMutation({
        mutationFn: async (data: LoginData) => {
            const res = await api.post('/auth/login', data);
            return res.data.data as AuthResponse;
        },
        onSuccess: (data) => {
            setAuth(data.user, data.accessToken, data.refreshToken);
            router.push('/projects');
        },
    });

    const registerMutation = useMutation({
        mutationFn: async (data: RegisterData) => {
            const res = await api.post('/auth/register', data);
            return res.data.data as AuthResponse;
        },
        onSuccess: (data) => {
            setAuth(data.user, data.accessToken, data.refreshToken);
            router.push('/projects');
        },
    });

    const logout = () => {
        storeLogout();
        router.push('/login');
    };

    return {
        user,
        isAuthenticated,
        login: loginMutation.mutate,
        register: registerMutation.mutate,
        logout,
        isLoading: loginMutation.isPending || registerMutation.isPending,
        error: loginMutation.error || registerMutation.error,
        isLoginError: loginMutation.isError,
        isRegisterError: registerMutation.isError,
    };
}
