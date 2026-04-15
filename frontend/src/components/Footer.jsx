import logo from '../assets/logo.png';

export default function Footer() {
    return (
        <footer className="mt-auto py-12 w-full border-t border-subtle px-12 bg-white flex flex-col items-center justify-center gap-6">
            <a href="https://www.cultivarium.org" target="_blank" rel="noopener noreferrer" className="opacity-80 hover:opacity-100 transition-opacity">
                <img src={logo} alt="Cultivarium" className="h-8 grayscale hover:grayscale-0 transition-all duration-500" />
            </a>

            <div className="flex flex-col items-center gap-2">
                <span className="text-[10px] font-mono text-secondary/60 uppercase tracking-widest">
                    © Cultivarium 2026
                </span>
                <a
                    href="https://www.cultivarium.org"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-secondary hover:text-accent transition-colors font-light"
                >
                    www.cultivarium.org
                </a>
            </div>
        </footer>
    );
}
