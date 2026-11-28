import { useState, useEffect, useMemo } from "react";
import { quizApi } from "@/lib/api";
import { useFlashcardLogic } from "./useFlashcardLogic";
import FlashcardDeck from "./FlashcardDeck";
import FlashcardToolbar, { HeaderSelect } from "./FlashcardToolbar";
import ReviewList from "./ReviewList";

const CATEGORIES = ["Software", "Technology", "Sport", "Business", "Lifestyle", "Travel"] as const;
const LEVELS = ["Basic", "Intermediate", "Advanced"].map((l) => ({ value: l, label: l }));
const TYPES = [
    { value: "", label: "Tümü" },
    { value: "Noun", label: "Noun" },
    { value: "Verb", label: "Verb" },
    { value: "Adjective", label: "Adjective" },
    { value: "Adverb", label: "Adverb" },
    { value: "Other", label: "Other" },
];

export default function GlobalFlashcards({ currentView, setCurrentView }: any) {
    const [level, setLevel] = useState<string>("Intermediate");
    const [category, setCategory] = useState<string>("");
    const [wordType, setWordType] = useState<string>("");
    const categoryOptions = useMemo(
        () => [{ value: "", label: "Tümü" }, ...[...CATEGORIES].sort(() => Math.random() - 0.5).map((c) => ({ value: c, label: c }))],
        []
    );

    const deck = useFlashcardLogic({
        fetchFn: () => quizApi.getGlobalWords(level, category || undefined, wordType || undefined) as Promise<any[]>,
        wordField: "word",
    });

    useEffect(() => {
        deck.fetchWords();
    }, [level, category, wordType]);

    return (
        <div className="w-full flex flex-col lg:flex-row items-start gap-6">
            <FlashcardToolbar
                currentView={currentView}
                setCurrentView={setCurrentView}
                showLang={deck.showLang}
                onToggleLang={deck.toggleLang}
            >
                <HeaderSelect label="Seviye" value={level} options={LEVELS} onChange={setLevel} neutral />
                <HeaderSelect label="Kategori" value={category} options={categoryOptions} onChange={setCategory} />
                <HeaderSelect label="Tür" value={wordType} options={TYPES} onChange={setWordType} />
            </FlashcardToolbar>

            <div className="flex-1 min-w-0 w-full lg:min-h-[560px] flex items-start justify-center">
                <div className="w-full">
                    <FlashcardDeck deck={deck} />
                </div>
            </div>

            <ReviewList deck={deck} />
        </div>
    );
}
