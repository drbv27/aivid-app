'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { useProjects } from '@/hooks/use-projects';

const formSchema = z.object({
    name: z.string().min(1, 'Project name is required').max(100, 'Name too long'),
    description: z.string().max(500, 'Description too long').optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface ProjectFormProps {
    onSuccess?: () => void;
}

export default function ProjectForm({ onSuccess }: ProjectFormProps) {
    const router = useRouter();
    const { createProject } = useProjects();

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: '',
            description: '',
        },
    });

    async function onSubmit(values: FormValues) {
        try {
            const project = await createProject.mutateAsync({
                name: values.name,
                description: values.description || undefined,
            });
            onSuccess?.();
            router.push(`/editor/${project.id}`);
        } catch {
            form.setError('root', {
                message: 'Failed to create project. Please try again.',
            });
        }
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Project Name</FormLabel>
                            <FormControl>
                                <Input
                                    placeholder="My Awesome Video"
                                    disabled={createProject.isPending}
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Description (optional)</FormLabel>
                            <FormControl>
                                <Textarea
                                    placeholder="A short description of your video project..."
                                    disabled={createProject.isPending}
                                    rows={3}
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                {form.formState.errors.root && (
                    <p className="text-sm text-destructive">
                        {form.formState.errors.root.message}
                    </p>
                )}
                <Button
                    type="submit"
                    className="w-full"
                    disabled={createProject.isPending}
                >
                    {createProject.isPending ? 'Creating...' : 'Create Project'}
                </Button>
            </form>
        </Form>
    );
}
