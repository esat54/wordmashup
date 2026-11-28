import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { X } from "lucide-react";
import { quizApi } from "@/lib/api";
import { useFlashcardLogic } from "./useFlashcardLogic";
import FlashcardDeck from "./FlashcardDeck";
import FlashcardToolbar, { HeaderSelect } from "./FlashcardToolbar";
import ReviewList from "./ReviewList";

const TYPE_OPTIONS = [
    { value: "", label: "Tümü" },
    { value: "noun", label: "İsim" },
    { value: "verb", label: "Fiil" },
    { value: "adjective", label: "Sıfat" },
    { value: "adverb", label: "Zarf" },
    { value: "preposition", label: "Edat" },
    { value: "conjunction", label: "Bağlaç" },
    { value: "pronoun", label: "Zamir" },
    { value: "phrasal_verb", label: "Fiil Öbeği" },
    { value: "other", label: "Diğer" },
];
const FAVORITE_OPTIONS = [
    { value: "", label: "Tümü" },
    { value: "true", label: "Favoriler" },
    { value: "false", label: "Favori olmayanlar" },
];
const UNKNOWN_OPTIONS = [
    { value: "", label: "Tümü" },
    { value: "true", label: "Bilinmeyenler" },
    { value: "false", label: "Bilinenler" },
];

export default function UserFlashcards({ currentView, setCurrentView }: any) {
    const router = useRouter();
    const [wordType, setWordType] = useState("");
    const [favoriteFilter, setFavoriteFilter] = useState("");
    const [unknownFilter, setUnknownFilter] = useState("");
    const skipNextFilteredShuffle = useRef(false);

    const updateFilterQuery = (updates: Record<string, string>) => {
        const query = { ...router.query };
        Object.entries(updates).forEach(([key, value]) => {
            if (value) query[key] = value;
            else delete query[key];
        });
        void router.replace(
            { pathname: router.pathname, query },
            undefined,
            { shallow: true, scroll: false },
        );
    };

    const deck = useFlashcardLogic({
        fetchFn: async () => {
            const words = await quizApi.getUserWords() as any[];
            skipNextFilteredShuffle.current = true;
            return words;
        },
        wordField: "text",
        displayCount: 100,
    });

    const filteredWords = useMemo(() => {
        return deck.allWords.filter((word: any) => {
            if (wordType && word.type !== wordType) return false;
            if (favoriteFilter === "true" && !word.favorite) return false;
            if (favoriteFilter === "false" && word.favorite) return false;
            if (unknownFilter === "true" && !word.isUnknown) return false;
            if (unknownFilter === "false" && word.isUnknown) return false;
            return true;
        });
    }, [deck.allWords, wordType, favoriteFilter, unknownFilter]);

    useEffect(() => {
        deck.fetchWords();
    }, []);

    useEffect(() => {
        if (!router.isReady) return;

        const getQueryValue = (value: string | string[] | undefined) =>
            Array.isArray(value) ? value[0] || "" : value || "";
        const queryType = getQueryValue(router.query.type);
        const queryFavorite = getQueryValue(router.query.favorite);
        const queryUnknown = getQueryValue(router.query.unknown);
        const validTypes = ["noun", "verb", "adjective", "adverb", "preposition", "conjunction", "pronoun", "phrasal_verb", "other"];

        setWordType(validTypes.includes(queryType) ? queryType : "");
        setFavoriteFilter(["true", "false"].includes(queryFavorite) ? queryFavorite : "");
        setUnknownFilter(["true", "false"].includes(queryUnknown) ? queryUnknown : "");
    }, [router.isReady, router.query]);

    useEffect(() => {
        if (skipNextFilteredShuffle.current) {
            skipNextFilteredShuffle.current = false;
            return;
        }
        deck.handleShuffle(filteredWords);
    }, [filteredWords, deck.handleShuffle]);

    const clearFilters = () => {
        setWordType("");
        setFavoriteFilter("");
        setUnknownFilter("");
        updateFilterQuery({ type: "", favorite: "", unknown: "" });
    };

    const hasFilters = !!(wordType || favoriteFilter || unknownFilter);

    return (
        <div className="w-full flex flex-col lg:flex-row items-start gap-6">
            <FlashcardToolbar
                currentView={currentView}
                setCurrentView={setCurrentView}
                showLang={deck.showLang}
                onToggleLang={deck.toggleLang}
            >
                <HeaderSelect
                    label="Tür"
                    value={wordType}
                    options={TYPE_OPTIONS}
                    onChange={(value) => {
                        setWordType(value);
                        updateFilterQuery({ type: value });
                    }}
                />
                <HeaderSelect
                    label="Favori"
                    value={favoriteFilter}
                    options={FAVORITE_OPTIONS}
                    onChange={(value) => {
                        setFavoriteFilter(value);
                        updateFilterQuery({ favorite: value });
                    }}
                />
                <HeaderSelect
                    label="Durum"
                    value={unknownFilter}
                    options={UNKNOWN_OPTIONS}
                    onChange={(value) => {
                        setUnknownFilter(value);
                        updateFilterQuery({ unknown: value });
                    }}
                />
                {hasFilters && (
                    <button
                        type="button"
                        onClick={clearFilters}
                        title={`Filtreleri temizle (${filteredWords.length} kelime)`}
                        aria-label="Filtreleri temizle"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 sm:h-9 sm:w-9 text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-800 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
                    >
                        <X className="h-4 w-4" />
                    </button>
                )}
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
