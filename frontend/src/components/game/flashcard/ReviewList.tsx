import { Volume2, RotateCcw, ListChecks } from "lucide-react";

export default function ReviewList({ deck }: { deck: any }) {
    const items = deck.words
        .filter((_: any, i: number) => deck.statuses[i] === "unknown")
        .map((w: any) => deck.mapWord(w));

    return (
        <aside className="w-full max-w-md mx-auto lg:mx-0 lg:max-w-none lg:w-[300px] lg:mt-4 shrink-0 self-start flex flex-col rounded-lg border border-slate-200 dark:border-gray-700 bg-white/95 dark:bg-gray-800/95 shadow-md overflow-hidden lg:max-h-[560px]">
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-gray-700 bg-slate-100/70 dark:bg-gray-900/60">
                <h2 className="text-sm font-bold text-slate-800 dark:text-gray-100">Tekrar Listesi</h2>
                <span className="min-w-[24px] rounded-full bg-red-100 dark:bg-red-900/30 px-2 py-0.5 text-center text-[11px] font-bold text-red-600 dark:text-red-400">
                    {items.length}
                </span>
            </div>

            {items.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                    <ListChecks className="w-8 h-8 text-slate-300 dark:text-gray-600" />
                    <p className="text-xs text-slate-500 dark:text-gray-400">
                        &quot;Bilmiyorum&quot; dediğin kelimeler burada birikir.
                    </p>
                </div>
            ) : (
                <ul className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-gray-700">
                    {items.map((w: any, i: number) => (
                        <li key={`${w._id || w.text}-${i}`} className="flex items-center gap-3 px-4 py-2.5">
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold lowercase text-slate-800 dark:text-gray-100">{w.text}</p>
                                <p className="truncate text-xs lowercase text-slate-500 dark:text-gray-400">{w.translation}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => deck.speakText(w.text)}
                                className="shrink-0 p-1.5 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-200 dark:hover:bg-indigo-800/40 transition-colors"
                                aria-label={`${w.text} seslendir`}
                            >
                                <Volume2 className="w-3.5 h-3.5" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <div className="p-3 border-t border-slate-200 dark:border-gray-700">
                <button
                    type="button"
                    onClick={() => deck.restart(true)}
                    disabled={items.length === 0}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                    <RotateCcw className="w-4 h-4" />
                    Bunları Tekrar Çalış
                </button>
            </div>
        </aside>
    );
}
