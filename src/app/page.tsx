import AgriHealthWizard from '@/components/agri-health-wizard';
import { Icons } from '@/components/icons';

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center">
          <div className="mr-4 flex items-center">
            <Icons.Leaf className="h-8 w-8 mr-2 text-primary" />
            <span className="font-bold text-xl font-headline">AgriHealth</span>
          </div>
        </div>
      </header>
      <main className="flex-1">
        <AgriHealthWizard />
      </main>
      <footer className="py-6 md:px-8 md:py-0 bg-background/95 border-t">
        <div className="container flex flex-col items-center justify-between gap-4 md:h-24 md:flex-row">
          <p className="text-balance text-center text-sm leading-loose text-muted-foreground md:text-left">
            Empowering farmers with AI technology.
          </p>
        </div>
      </footer>
    </div>
  );
}
