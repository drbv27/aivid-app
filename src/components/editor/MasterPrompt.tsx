'use client';

import { useState } from 'react';
import { Wand2, Loader2, Check, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useAI } from '@/hooks/use-ai';
import { ScenePrompt } from '@/types';

interface MasterPromptProps {
    isOpen: boolean;
    onClose: () => void;
    onCreateScenes: (prompts: ScenePrompt[]) => void;
}

const SCENE_COUNT_OPTIONS = [3, 5, 7, 10];

export default function MasterPrompt({
    isOpen,
    onClose,
    onCreateScenes,
}: MasterPromptProps) {
    const [masterPrompt, setMasterPrompt] = useState('');
    const [sceneCount, setSceneCount] = useState(5);
    const [selectedProvider, setSelectedProvider] = useState<'openai' | 'anthropic' | 'mock'>('openai');
    const [generatedPrompts, setGeneratedPrompts] = useState<ScenePrompt[]>([]);
    const [step, setStep] = useState<'input' | 'preview'>('input');

    const { providers, distributePrompt } = useAI();

    const handleGenerate = async () => {
        try {
            const result = await distributePrompt.mutateAsync({
                masterPrompt,
                sceneCount,
                provider: selectedProvider,
            });
            setGeneratedPrompts(result.scenes);
            setStep('preview');
        } catch (error) {
            console.error('Failed to distribute prompt:', error);
        }
    };

    const handleConfirm = () => {
        onCreateScenes(generatedPrompts);
        handleReset();
        onClose();
    };

    const handleReset = () => {
        setMasterPrompt('');
        setSceneCount(5);
        setGeneratedPrompts([]);
        setStep('input');
    };

    const handleClose = () => {
        handleReset();
        onClose();
    };

    const availableProviders = providers.filter((p) => p.available);

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] sm:max-h-[85vh] overflow-hidden flex flex-col p-4 sm:p-6">
                <DialogHeader className="pb-2 sm:pb-4">
                    <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
                        <Wand2 className="h-4 w-4 sm:h-5 sm:w-5" />
                        Master Prompt
                    </DialogTitle>
                    <DialogDescription className="text-xs sm:text-sm">
                        {step === 'input'
                            ? 'Describe your story and let AI break it into individual scene prompts.'
                            : 'Review the generated scene prompts before creating scenes.'}
                    </DialogDescription>
                </DialogHeader>

                {step === 'input' ? (
                    <div className="flex-1 space-y-3 sm:space-y-4 py-2 sm:py-4 overflow-y-auto">
                        {/* Master Prompt Input */}
                        <div className="space-y-1.5 sm:space-y-2">
                            <Label htmlFor="master-prompt" className="text-sm">Story Description</Label>
                            <textarea
                                id="master-prompt"
                                value={masterPrompt}
                                onChange={(e) => setMasterPrompt(e.target.value)}
                                placeholder="Example: A robot discovers emotions while exploring an abandoned city..."
                                className={cn(
                                    'w-full min-h-[120px] sm:min-h-[150px] px-3 py-2 rounded-md border bg-transparent',
                                    'text-sm resize-none',
                                    'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
                                    'placeholder:text-muted-foreground'
                                )}
                            />
                            <p className="text-[10px] sm:text-xs text-muted-foreground">
                                {masterPrompt.length} / 2000 characters
                            </p>
                        </div>

                        {/* Scene Count */}
                        <div className="space-y-1.5 sm:space-y-2">
                            <Label className="text-sm">Number of Scenes</Label>
                            <div className="flex flex-wrap gap-1.5 sm:gap-2">
                                {SCENE_COUNT_OPTIONS.map((count) => (
                                    <Button
                                        key={count}
                                        variant={sceneCount === count ? 'default' : 'outline'}
                                        size="sm"
                                        className="h-8 px-3 text-xs sm:text-sm"
                                        onClick={() => setSceneCount(count)}
                                    >
                                        {count}
                                    </Button>
                                ))}
                                <input
                                    type="number"
                                    min={1}
                                    max={20}
                                    value={sceneCount}
                                    onChange={(e) => setSceneCount(Math.min(20, Math.max(1, parseInt(e.target.value) || 1)))}
                                    className="w-14 sm:w-16 px-2 py-1 rounded-md border bg-transparent text-xs sm:text-sm text-center h-8"
                                />
                            </div>
                        </div>

                        {/* AI Provider */}
                        <div className="space-y-1.5 sm:space-y-2">
                            <Label className="text-sm">AI Provider</Label>
                            <div className="flex flex-wrap gap-1.5 sm:gap-2">
                                {/* Filter out mock provider - keep code for future use */}
                                {providers
                                    .filter((provider) => provider.id !== 'mock')
                                    .map((provider) => (
                                    <Button
                                        key={provider.id}
                                        variant={selectedProvider === provider.id ? 'default' : 'outline'}
                                        size="sm"
                                        className="h-8 text-xs sm:text-sm"
                                        onClick={() => setSelectedProvider(provider.id as 'openai' | 'anthropic' | 'mock')}
                                        disabled={!provider.available}
                                    >
                                        {provider.name}
                                        {!provider.available && (
                                            <span className="ml-1 text-[10px] sm:text-xs text-muted-foreground">(N/A)</span>
                                        )}
                                    </Button>
                                ))}
                            </div>
                            {availableProviders.filter(p => p.id !== 'mock').length === 0 && (
                                <p className="text-[10px] sm:text-xs text-yellow-600 flex items-center gap-1">
                                    <AlertCircle className="h-3 w-3" />
                                    No AI providers configured. Please configure OpenAI or Anthropic API keys.
                                </p>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 py-2 sm:py-4 overflow-y-auto">
                        {/* Generated Prompts Preview */}
                        <div className="space-y-2 sm:space-y-3">
                            {generatedPrompts.map((prompt, index) => (
                                <div
                                    key={index}
                                    className="p-2 sm:p-3 rounded-lg border bg-muted/50"
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-[10px] sm:text-xs font-medium text-muted-foreground">
                                            Scene {prompt.order + 1}
                                        </span>
                                    </div>
                                    <p className="text-xs sm:text-sm">{prompt.prompt}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <DialogFooter className="gap-2 pt-2 sm:pt-4 flex-col-reverse sm:flex-row">
                    {step === 'input' ? (
                        <>
                            <Button variant="outline" onClick={handleClose} className="w-full sm:w-auto">
                                Cancel
                            </Button>
                            <Button
                                onClick={handleGenerate}
                                disabled={
                                    !masterPrompt.trim() ||
                                    masterPrompt.length < 10 ||
                                    distributePrompt.isPending
                                }
                                className="w-full sm:w-auto"
                            >
                                {distributePrompt.isPending ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        <span className="text-sm">Generating...</span>
                                    </>
                                ) : (
                                    <>
                                        <Wand2 className="h-4 w-4 mr-2" />
                                        <span className="text-sm">Generate Prompts</span>
                                    </>
                                )}
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button variant="outline" onClick={() => setStep('input')} className="w-full sm:w-auto">
                                Back
                            </Button>
                            <Button onClick={handleConfirm} className="w-full sm:w-auto">
                                <Check className="h-4 w-4 mr-2" />
                                <span className="text-sm">Create {generatedPrompts.length} Scenes</span>
                            </Button>
                        </>
                    )}
                </DialogFooter>

                {/* Error display */}
                {distributePrompt.isError && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 text-sm">
                        <p className="flex items-center gap-2">
                            <AlertCircle className="h-4 w-4" />
                            Failed to generate prompts. Please try again.
                        </p>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
