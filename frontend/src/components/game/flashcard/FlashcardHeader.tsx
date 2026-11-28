import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { LogIn } from "lucide-react";
import Link from "next/link";
import UserFlashcards from "./UserFlashcards";
import GlobalFlashcards from "./GlobalFlashcards";
import { useAuth } from "@/context/AuthContext";
import FlashcardToolbar from "./FlashcardToolbar";

type View = "user" | "global";

export default function FlashcardHeader() {
    const router = useRouter();
    const { user, isTester } = useAuth();
    const canAccessUserQuiz = !!user && !isTester;

    const [currentView, setCurrentView] = useState<View>("global");

    useEffect(() => {
        if (!router.isReady) return;
        setCurrentView(router.query.view === "user" ? "user" : "global");
    }, [router.isReady, router.query.view]);

    const changeView = (view: View) => {
        setCurrentView(view);
        void router.replace(
            {
                pathname: router.pathname,
                query: view === "global" ? { view } : { ...router.query, view },
            },
            undefined,
            { shallow: true, scroll: false },
        );
    };

    return (
        <div className="rounded-lg min-h-[500px]">
            {currentView === "user" ? (
                canAccessUserQuiz ? (
                    <UserFlashcards currentView={currentView} setCurrentView={changeView} canAccessUserQuiz={canAccessUserQuiz} />
                ) : (
                    <div className="flex flex-col items-center justify-center min-h-[400px] gap-5 text-center px-4">
                        <FlashcardToolbar currentView={currentView} setCurrentView={changeView} />
                        <div className="w-16 h-16 rounded-2xl bg-sky-50 dark:bg-sky-900/30 flex items-center justify-center">
                            <LogIn className="w-8 h-8 text-sky-600 dark:text-sky-400" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-800 dark:text-gray-100 mb-1">Giriş Yapmanız Gerekiyor</h3>
                            <p className="text-sm text-slate-500 dark:text-gray-400 max-w-xs">
                                Kendi kelime listenizle flashcard çalışmak için hesabınıza giriş yapın.
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <Link
                                href="/login"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 transition-colors"
                            >
                                <LogIn className="w-4 h-4" />
                                Giriş Yap
                            </Link>
                            <Link
                                href="/register"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-900/30 hover:bg-sky-100 dark:hover:bg-sky-900/50 border border-sky-200 dark:border-sky-800 transition-colors"
                            >
                                Hesap Oluştur
                            </Link>
                        </div>
                    </div>
                )
            ) : (
                <GlobalFlashcards currentView={currentView} setCurrentView={changeView} canAccessUserQuiz={canAccessUserQuiz} />
            )}
        </div>
    );
}
