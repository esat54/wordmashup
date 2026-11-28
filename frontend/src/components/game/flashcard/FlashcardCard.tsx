import { Volume2, RotateCcw } from "lucide-react";

interface FlashcardCardProps {
    word: any;
    showLang: "TR" | "EN";
    flipped: boolean;
    onFlip: () => void;
    onSpeak: () => void;
}

export default function FlashcardCard({ word, showLang, flipped, onFlip, onSpeak }: FlashcardCardProps) {
    const frontText = showLang === "TR" ? word?.translation : word?.text;
    const backText = showLang === "TR" ? word?.text : word?.translation;
    const frontLabel = showLang === "TR" ? "Türkçe" : "English";
    const backLabel = showLang === "TR" ? "English" : "Türkçe";

    return (
        <div className="w-full max-w-md mx-auto [perspective:1200px]">
            <div
                role="button"
                tabIndex={0}
                aria-label="Kartı çevir"
                onClick={onFlip}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onFlip();
                    }
                }}
                className={`relative h-72 sm:h-80 w-full cursor-pointer select-none rounded-2xl transition-transform duration-500 ease-out [transform-style:preserve-3d] outline-none ${flipped ? "[transform:rotateY(180deg)]" : ""
                    }`}
            >
                {/* front face */}
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl border border-slate-200 dark:border-gray-700 bg-gradient-to-br from-sky-50 to-white dark:from-gray-800 dark:to-gray-900 shadow-lg [backface-visibility:hidden] px-6">
                    <span className="absolute top-4 left-4 text-[10px] font-bold uppercase tracking-widest text-sky-500 dark:text-sky-400">
                        {frontLabel}
                    </span>
                    {word?.type && (
                        <span className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-500 bg-slate-100 dark:bg-gray-700 px-2 py-1 rounded-md">
                            {word.type}
                        </span>
                    )}
                    <p className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-white text-center break-words lowercase">
                        {frontText}
                    </p>
                    {showLang === "EN" && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onSpeak();
                            }}
                            className="absolute bottom-4 right-4 p-2 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-200 dark:hover:bg-indigo-800/40 transition-colors"
                            aria-label="Kelimeyi seslendir"
                        >
                            <Volume2 className="w-4 h-4" />
                        </button>
                    )}
                    <span className="absolute bottom-4 left-4 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 dark:text-gray-500">
                        <RotateCcw className="w-3 h-3" /> Çevirmek için dokun
                    </span>
                </div>

                {/* back face */}
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl border border-sky-200 dark:border-sky-800/60 bg-gradient-to-br from-sky-600 to-blue-700 shadow-lg [backface-visibility:hidden] [transform:rotateY(180deg)] px-6">
                    <span className="absolute top-4 left-4 text-[10px] font-bold uppercase tracking-widest text-sky-100">
                        {backLabel}
                    </span>
                    {word?.type && (
                        <span className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-wider text-sky-100 bg-white/10 px-2 py-1 rounded-md">
                            {word.type}
                        </span>
                    )}
                    <p className="text-2xl sm:text-3xl font-black text-white text-center break-words lowercase">
                        {backText}
                    </p>
                    {showLang === "TR" && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onSpeak();
                            }}
                            className="absolute bottom-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
                            aria-label="Kelimeyi seslendir"
                        >
                            <Volume2 className="w-4 h-4" />
                        </button>
                    )}
                    <span className="absolute bottom-4 left-4 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-100/80">
                        <RotateCcw className="w-3 h-3" /> Çevirmek için dokun
                    </span>
                </div>
            </div>
        </div>
    );
}
