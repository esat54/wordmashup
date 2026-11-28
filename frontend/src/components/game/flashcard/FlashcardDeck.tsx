import { ChevronLeft, ChevronRight, X, Check, Shuffle, PartyPopper, RotateCcw } from "lucide-react";
import FlashcardCard from "./FlashcardCard";

const SK = "rounded bg-slate-200 dark:bg-gray-700 text-transparent select-none";

function DeckSkeleton() {
    return (
        <div className="flex flex-col gap-6 py-2 animate-pulse" aria-hidden="true">
            <div className="w-full max-w-md mx-auto flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                    <span className={SK}>1 / 20</span>
                    <div className="flex items-center gap-3">
                        <span className={`inline-flex items-center gap-1 ${SK}`}>
                            <Check className="w-3.5 h-3.5" /> 0
                        </span>
                        <span className={`inline-flex items-center gap-1 ${SK}`}>
                            <X className="w-3.5 h-3.5" /> 0
                        </span>
                    </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-gray-700" />
            </div>

            <div className="w-full max-w-md mx-auto">
                <div className="relative h-72 sm:h-80 w-full flex flex-col items-center justify-center rounded-2xl border border-slate-200 dark:border-gray-700 bg-gradient-to-br from-sky-50 to-white dark:from-gray-800 dark:to-gray-900 shadow-lg px-6">
                    <span className={`absolute top-4 left-4 text-[10px] font-bold uppercase tracking-widest ${SK}`}>
                        English
                    </span>
                    <span className={`absolute top-4 right-4 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-slate-200 dark:bg-gray-700 text-transparent select-none`}>
                        noun
                    </span>
                    <p className={`text-2xl sm:text-3xl font-black lowercase rounded-lg ${SK}`}>
                        individual
                    </p>
                    <span className="absolute bottom-4 right-4 p-2 rounded-full bg-slate-200 dark:bg-gray-700">
                        <span className="block w-4 h-4" />
                    </span>
                    <span className={`absolute bottom-4 left-4 inline-flex items-center gap-1 text-[11px] font-semibold ${SK}`}>
                        <RotateCcw className="w-3 h-3" /> Çevirmek için dokun
                    </span>
                </div>
            </div>

            <div className="flex items-center justify-center gap-3">
                <span className="p-2.5 rounded-full bg-slate-200 dark:bg-gray-700">
                    <span className="block w-4 h-4" />
                </span>
                <span className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold bg-slate-200 dark:bg-gray-700 text-transparent select-none">
                    <X className="w-4 h-4" />
                    Bilmiyorum
                </span>
                <span className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold bg-slate-200 dark:bg-gray-700 text-transparent select-none">
                    <Check className="w-4 h-4" />
                    Biliyorum
                </span>
                <span className="p-2.5 rounded-full bg-slate-200 dark:bg-gray-700">
                    <span className="block w-4 h-4" />
                </span>
            </div>

            <span className={`mx-auto inline-flex items-center gap-1.5 text-xs font-semibold ${SK}`}>
                <Shuffle className="w-3.5 h-3.5" />
                Desteyi Karıştır
            </span>
        </div>
    );
}

export default function FlashcardDeck({ deck }: { deck: any }) {
    const {
        words,
        loading,
        showLang,
        currentIndex,
        flipped,
        knownCount,
        unknownCount,
        isFinished,
        handleFlip,
        handleSpeech,
        goNext,
        goPrev,
        markStatus,
        handleShuffle,
        restart,
        mapWord,
    } = deck;

    if (loading) return <DeckSkeleton />;

    if (!words.length) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-center px-4">
                <p className="text-sm text-slate-500 dark:text-gray-400">
                    Bu filtrelerle eşleşen kelime bulunamadı.
                </p>
            </div>
        );
    }

    if (isFinished) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-5 text-center px-4">
                <div className="w-16 h-16 rounded-2xl bg-sky-50 dark:bg-sky-900/30 flex items-center justify-center">
                    <PartyPopper className="w-8 h-8 text-sky-600 dark:text-sky-400" />
                </div>
                <div>
                    <h3 className="text-base font-bold text-slate-800 dark:text-gray-100 mb-1">Deste Tamamlandı!</h3>
                    <p className="text-sm text-slate-500 dark:text-gray-400">
                        {words.length} kelimeyi tamamladın.
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex flex-col items-center gap-0.5">
                        <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">{knownCount}</span>
                        <span className="text-[11px] font-semibold text-slate-400 dark:text-gray-500">Biliyorum</span>
                    </div>
                    <div className="h-8 w-px bg-slate-200 dark:bg-gray-700" />
                    <div className="flex flex-col items-center gap-0.5">
                        <span className="text-xl font-black text-red-500 dark:text-red-400">{unknownCount}</span>
                        <span className="text-[11px] font-semibold text-slate-400 dark:text-gray-500">Bilmiyorum</span>
                    </div>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                    {unknownCount > 0 && (
                        <button
                            type="button"
                            onClick={() => restart(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors"
                        >
                            <RotateCcw className="w-4 h-4" />
                            Bilmediklerimi Tekrar Çalış
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => restart(false)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-900/30 hover:bg-sky-100 dark:hover:bg-sky-900/50 border border-sky-200 dark:border-sky-800 transition-colors"
                    >
                        <Shuffle className="w-4 h-4" />
                        Baştan Başla
                    </button>
                </div>
            </div>
        );
    }

    const progress = ((currentIndex) / words.length) * 100;
    const currentWord = mapWord(words[currentIndex]);

    return (
        <div className="flex flex-col gap-6 py-2">
            <div className="w-full max-w-md mx-auto flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-gray-400">
                    <span>{currentIndex + 1} / {words.length}</span>
                    <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <Check className="w-3.5 h-3.5" /> {knownCount}
                        </span>
                        <span className="inline-flex items-center gap-1 text-red-500 dark:text-red-400">
                            <X className="w-3.5 h-3.5" /> {unknownCount}
                        </span>
                    </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-gray-700 overflow-hidden">
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all duration-300"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>

            <FlashcardCard
                word={currentWord}
                showLang={showLang}
                flipped={flipped}
                onFlip={handleFlip}
                onSpeak={handleSpeech}
            />

            <div className="flex items-center justify-center gap-3">
                <button
                    type="button"
                    onClick={goPrev}
                    disabled={currentIndex === 0}
                    className="p-2.5 rounded-full bg-slate-100 dark:bg-gray-700 text-slate-500 dark:text-gray-300 hover:bg-slate-200 dark:hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label="Önceki kart"
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                    type="button"
                    onClick={() => markStatus("unknown")}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-red-500 hover:bg-red-600 shadow-sm transition-colors"
                >
                    <X className="w-4 h-4" />
                    Bilmiyorum
                </button>

                <button
                    type="button"
                    onClick={() => markStatus("known")}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 shadow-sm transition-colors"
                >
                    <Check className="w-4 h-4" />
                    Biliyorum
                </button>

                <button
                    type="button"
                    onClick={goNext}
                    disabled={currentIndex >= words.length - 1}
                    className="p-2.5 rounded-full bg-slate-100 dark:bg-gray-700 text-slate-500 dark:text-gray-300 hover:bg-slate-200 dark:hover:bg-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label="Sonraki kart"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>

            <button
                type="button"
                onClick={() => handleShuffle()}
                className="mx-auto inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-gray-500 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
            >
                <Shuffle className="w-3.5 h-3.5" />
                Desteyi Karıştır
            </button>
        </div>
    );
}
