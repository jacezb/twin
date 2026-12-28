import Twin from '@/components/twin';

export default function Home() {
  return (
    <main className="h-dvh flex flex-col overflow-hidden bg-gradient-to-br from-slate-50 to-gray-100">
      <div className="flex-1 flex flex-col min-h-0 w-full max-w-5xl mx-auto px-3 sm:px-6 py-3 sm:py-6">
        <header className="shrink-0 mb-3 sm:mb-6">
          <h1 className="text-2xl sm:text-4xl font-bold text-center text-gray-800 mb-1 sm:mb-2">
            AI in Production
          </h1>
          <p className="text-sm sm:text-base text-center text-gray-600">
            Deploy your Digital Twin to the cloud
          </p>
        </header>

        <div className="flex-1 min-h-0">
          <Twin />
        </div>

        <footer className="shrink-0 mt-3 sm:mt-4 text-center text-xs sm:text-sm text-gray-500">
          <p>Week 2: Building Your Digital Twin</p>
        </footer>
      </div>
    </main>
  );
}