'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { useProjects } from "@/hooks/use-projects";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import Link from "next/link";
import { Plus, Video, Calendar } from "lucide-react";
import ProjectForm from "@/components/forms/ProjectForm";
import { ProjectsGridSkeleton } from "@/components/skeletons";

export default function ProjectsPage() {
    const { projects, isLoading } = useProjects();
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    return (
        <div className="h-full flex flex-col max-w-7xl mx-auto">
            {/* Header - fixed at top */}
            <div className="flex-shrink-0 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 sm:pb-6">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold">Projects</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Manage your video projects
                    </p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="w-full sm:w-auto">
                            <Plus className="mr-2 h-4 w-4" />
                            New Project
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Create New Project</DialogTitle>
                        </DialogHeader>
                        <ProjectForm onSuccess={() => setIsDialogOpen(false)} />
                    </DialogContent>
                </Dialog>
            </div>

            {/* Scrollable content area */}
            <div className="flex-1 min-h-0 overflow-y-auto -mx-1 px-1">
                {/* Loading state with skeletons */}
                {isLoading ? (
                    <ProjectsGridSkeleton count={6} />
                ) : projects.length === 0 ? (
                    /* Empty state */
                    <Card className="py-12">
                        <CardContent className="flex flex-col items-center text-center">
                            <Video className="h-12 w-12 text-muted-foreground/50 mb-4" />
                            <h3 className="text-lg font-semibold mb-2">No projects yet</h3>
                            <p className="text-sm text-muted-foreground mb-4 max-w-sm">
                                Create your first project to start generating AI videos
                            </p>
                            <Button onClick={() => setIsDialogOpen(true)}>
                                <Plus className="mr-2 h-4 w-4" />
                                Create Project
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    /* Projects grid */
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
                        {projects.map((project) => (
                            <Link href={`/editor/${project.id}`} key={project.id}>
                                <Card className="h-full hover:bg-muted/50 hover:border-primary/50 transition-colors cursor-pointer group">
                                    <CardHeader className="pb-3">
                                        <div className="flex items-start justify-between">
                                            <CardTitle className="text-base sm:text-lg line-clamp-1 group-hover:text-primary transition-colors">
                                                {project.name}
                                            </CardTitle>
                                            <Video className="h-4 w-4 text-muted-foreground flex-shrink-0 ml-2" />
                                        </div>
                                        {project.description && (
                                            <CardDescription className="line-clamp-2 text-xs sm:text-sm">
                                                {project.description}
                                            </CardDescription>
                                        )}
                                    </CardHeader>
                                    <CardContent className="pt-0">
                                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                            <Calendar className="h-3 w-3" />
                                            <span>
                                                {new Date(project.updatedAt).toLocaleDateString(undefined, {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    year: 'numeric'
                                                })}
                                            </span>
                                        </div>
                                    </CardContent>
                                </Card>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
