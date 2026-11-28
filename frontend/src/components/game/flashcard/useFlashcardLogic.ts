

import { useState, useEffect, useCallback, useRef } from "react";

interface UseFlashcardLogicProps {
    fetchFn: () => Promise<any[]>;
    wordField?: "text" | "word";
    displayCount?: number;
}

function pickRandom<T>(pool: T[], count: number): T[] {
    const arr = [...pool];
    const n = Math.min(count, arr.length);
    for (let i = arr.length - 1; i > arr.length - n - 1 && i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.slice(arr.length - n);
}

export function useFlashcardLogic({ fetchFn, wordField = "text", displayCount = 20 }: UseFlashcardLogicProps) {
    const [allWords, setAllWords] = useState<any[]>([]);
    const [words, setWords] = useState<any[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [showLang, setShowLang] = useState<"TR" | "EN">("EN");
    const [currentIndex, setCurrentIndex] = useState<number>(0);
    const [flipped, setFlipped] = useState<boolean>(false);
    const [statuses, setStatuses] = useState<(null | "known" | "unknown")[]>([]);

    const requestCounter = useRef(0);

    const shuffleFromPool = useCallback((pool: any[]) => {
        const selected = pickRandom(pool, displayCount);
        setWords(selected);
        setStatuses(new Array(selected.length).fill(null));
        setCurrentIndex(0);
        setFlipped(false);
    }, [displayCount]);

    const fetchWords = async () => {
        const requestId = ++requestCounter.current;
        setLoading(true);
        setWords([]);

        try {
            const data = await fetchFn();

            if (requestId === requestCounter.current) {
                setAllWords(data);
                shuffleFromPool(data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            if (requestId === requestCounter.current) {
                setLoading(false);
            }
        }
    };

    const getWordText = (w: any) => w?.[wordField] || "";
    const getTranslation = (w: any) => w?.translation || "";

    const mapWord = (w: any) => ({
        ...w,
        text: getWordText(w),
        translation: getTranslation(w),
    });

    const handleFlip = () => setFlipped((prev) => !prev);

    const speakText = (textToSpeak: string) => {
        if (!textToSpeak) return;

        if (!window.speechSynthesis) {
            alert("Tarayıcınız seslendirme özelliğini desteklemiyor.");
            return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.lang = "en-US";
        utterance.rate = 0.7;
        utterance.pitch = 1;
        window.speechSynthesis.speak(utterance);
    };

    const handleSpeech = () => speakText(getWordText(words[currentIndex]));

    const goNext = useCallback(() => {
        setFlipped(false);
        setCurrentIndex((prev) => Math.min(prev + 1, words.length));
    }, [words.length]);

    const goPrev = useCallback(() => {
        setFlipped(false);
        setCurrentIndex((prev) => Math.max(prev - 1, 0));
    }, []);

    const markStatus = (status: "known" | "unknown") => {
        setStatuses((prev) => {
            const next = [...prev];
            next[currentIndex] = status;
            return next;
        });
        goNext();
    };

    const handleShuffle = useCallback((pool: any[] = allWords) => {
        shuffleFromPool(pool);
    }, [allWords, shuffleFromPool]);

    const toggleLang = () => {
        setShowLang((prev) => (prev === "TR" ? "EN" : "TR"));
        setFlipped(false);
    };

    const restart = (onlyUnknown = false) => {
        if (onlyUnknown) {
            const unknownWords = words.filter((_, i) => statuses[i] === "unknown");
            shuffleFromPool(unknownWords.length ? unknownWords : allWords);
        } else {
            shuffleFromPool(allWords);
        }
    };

    const knownCount = statuses.filter((s) => s === "known").length;
    const unknownCount = statuses.filter((s) => s === "unknown").length;
    const isFinished = words.length > 0 && currentIndex >= words.length;

    return {
        words,
        allWords,
        loading,
        showLang,
        currentIndex,
        flipped,
        statuses,
        knownCount,
        unknownCount,
        isFinished,
        fetchWords,
        handleFlip,
        handleSpeech,
        speakText,
        goNext,
        goPrev,
        markStatus,
        handleShuffle,
        toggleLang,
        restart,
        mapWord,
    };
}
