import { Video } from 'lucide-react';

export default function Footer() {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="flex-shrink-0 border-t bg-background">
            <div className="container mx-auto px-4 py-4 md:py-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                    {/* Logo and brand */}
                    <div className="flex items-center gap-2">
                        <Video className="h-5 w-5 text-primary" />
                        <span className="font-semibold">AI Video Generator</span>
                    </div>

                    {/* Copyright */}
                    <p className="text-sm text-muted-foreground text-center">
                        {currentYear} AI Video Generator. All rights reserved.
                    </p>

                    {/* Links */}
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <a href="#" className="hover:text-foreground transition-colors">
                            Privacy
                        </a>
                        <a href="#" className="hover:text-foreground transition-colors">
                            Terms
                        </a>
                        <a href="#" className="hover:text-foreground transition-colors">
                            Help
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
