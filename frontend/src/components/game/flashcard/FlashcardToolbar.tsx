import { ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Languages } from "lucide-react";

export const HEADER_SLOT_ID = "flashcard-header-slot";

type View = "user" | "global";

interface Option {
    value: string;
    label: string;
}

export function HeaderSelect({
    label,
    value,
    options,
    onChange,
    neutral = false,
}: {
    label: string;
    value: string;
    options: Option[];
    onChange: (value: string) => void;
    neutral?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const handleClick = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("mousedown", handleClick);
        document.addEventListener("keydown", handleKey);
        return () => {
            document.removeEventListener("mousedown", handleClick);
            document.removeEventListener("keydown", handleKey);
        };
    }, [open]);

    const selected = options.find((o) => o.value === value);
    const highlight = !neutral && value !== "";

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                aria-expanded={open}
                aria-haspopup="listbox"
                aria-label={label}
                title={label}
                onClick={() => setOpen((v) => !v)}
                className={`inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition-colors outline-none sm:h-9 sm:px-2.5 sm:text-xs ${highlight
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                    }`}
            >
                <span className="max-w-[72px] truncate sm:max-w-[110px]">{value && selected ? selected.label : label}</span>
                <ChevronDown className={`hidden h-3.5 w-3.5 opacity-60 sm:block lg:hidden xl:block transition-transform ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div
                    role="listbox"
                    className="absolute left-1/2 top-full z-50 mt-2 max-h-64 w-max min-w-[160px] -translate-x-1/2 overflow-auto rounded-xl border border-gray-200 bg-white p-1 shadow-xl dark:border-gray-700 dark:bg-gray-800"
                >
                    {options.map((option) => {
                        const isSelected = option.value === value;
                        return (
                            <button
                                key={option.value || "all"}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => {
                                    onChange(option.value);
                                    setOpen(false);
                                }}
                                className={`flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2 text-left text-sm transition-colors ${isSelected
                                    ? "bg-blue-50 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                                    : "text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700/60"
                                    }`}
                            >
                                {option.label}
                                {isSelected && <Check className="h-4 w-4" />}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default function FlashcardToolbar({
    currentView,
    setCurrentView,
    showLang,
    onToggleLang,
    children,
}: {
    currentView: View;
    setCurrentView: (view: View) => void;
    showLang?: "TR" | "EN";
    onToggleLang?: () => void;
    children?: ReactNode;
}) {
    const [slot, setSlot] = useState<HTMLElement | null>(null);

    useEffect(() => {
        setSlot(document.getElementById(HEADER_SLOT_ID));
    }, []);

    if (!slot) return null;

    const tabClass = (active: boolean) =>
        `h-full rounded-md px-2 text-[11px] font-semibold sm:px-2.5 sm:text-xs transition-colors ${active
            ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white"
            : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
        }`;

    return createPortal(
        <div className="pointer-events-auto flex flex-nowrap items-center justify-center gap-1 sm:gap-1.5">
            <div className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-lg bg-gray-100 p-1 dark:bg-gray-800 sm:h-9">
                <button type="button" onClick={() => setCurrentView("global")} className={tabClass(currentView === "global")}>
                    Genel
                </button>
                <button
                    type="button"
                    onClick={() => setCurrentView("user")}
                    className={`show-if-logged-in ${tabClass(currentView === "user")}`}
                >
                    Listem
                </button>
            </div>

            {children && <span aria-hidden className="mx-0.5 hidden h-5 w-px sm:block lg:hidden xl:block bg-gray-200 dark:bg-gray-700" />}
            {children}

            {onToggleLang && showLang && (
                <button
                    type="button"
                    onClick={onToggleLang}
                    title={`Ön yüz: ${showLang === "EN" ? "English" : "Türkçe"} (değiştirmek için tıkla)`}
                    aria-label="Kart dilini değiştir"
                    className="relative inline-flex h-8 w-8 shrink-0 items-center sm:h-9 sm:w-9 justify-center rounded-lg bg-gray-100 text-blue-600 transition-colors hover:bg-gray-200 dark:bg-gray-800 dark:text-blue-400 dark:hover:bg-gray-700"
                >
                    <Languages className="h-4 w-4 sm:h-5 sm:w-5" />
                    <span className="absolute -bottom-1 -right-1 rounded bg-blue-600 px-1 text-[9px] font-bold leading-[14px] text-white">
                        {showLang}
                    </span>
                </button>
            )}
        </div>,
        slot,
    );
}
