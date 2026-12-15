const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:3001";

function getAuthToken(): string | null {
    if (typeof window !== 'undefined') {
        return localStorage.getItem('token');
    }
    return null;
}

async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = getAuthToken();

    const headers: HeadersInit = {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers, // Dışarıdan özel header gelirse onları da ekle
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers,
        });

        if (!response) {
            throw new Error("Backend sunucusuna bağlanılamıyor. Lütfen backend sunucusunun çalıştığından emin olun.");
        }

        const contentType = response.headers.get("content-type");
        let data;

        if (contentType && contentType.includes("application/json")) {
            try {
                const text = await response.text();
                if (!text) {
                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }
                    throw new Error("Sunucudan boş yanıt alındı.");
                }
                data = JSON.parse(text);
            } catch (parseError: any) {
                console.error("JSON parse error:", parseError);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                throw new Error(`Sunucudan geçersiz yanıt alındı: ${parseError.message}`);
            }
        } else {
            const text = await response.text();
            if (!response.ok) {
                if (text.includes("<!DOCTYPE html>") || text.includes("<html")) {
                    throw new Error(`Backend route bulunamadı (${response.status}). Backend sunucusunu kontrol edin.`);
                }
                throw new Error(text || `HTTP ${response.status}: ${response.statusText}`);
            }
            return text as any;
        }

        if (!response.ok) {
            const errorMessage = data?.message || data?.error || `HTTP ${response.status}: ${response.statusText}`;
            throw new Error(errorMessage);
        }

        return data;

    } catch (error: any) {
        if (error.message === "Failed to fetch" || error.name === "TypeError") {
            throw new Error("Backend sunucusuna bağlanılamıyor. Lütfen backend sunucusunun çalıştığından emin olun.");
        }
        throw error;
    }
}



export const authApi = {

    register: (data: { name: string; email: string; password: string }) =>
        apiRequest("/api/auth/register", {
            method: "POST",
            body: JSON.stringify(data),
        }),

    login: (data: { email: string; password: string }) =>
        apiRequest("/api/auth/login", {
            method: "POST",
            body: JSON.stringify(data),
        }),

    changePassword: (data: { currentPassword: string; newPassword: string }) => {
        return apiRequest("/api/auth/change-password", {
            method: "POST",
            body: JSON.stringify(data),
        });
    },

    getUserInfo: () => {
        return apiRequest("/api/auth/me", {
            method: "GET",
        });
    },

    updateAvatar: (avatar: string | null) =>
        apiRequest("/api/auth/avatar", {
            method: "PATCH",
            body: JSON.stringify({ avatar }),
        }),

    deleteAccount: (data: { password: string }) => {
        return apiRequest("/api/auth/account", {
            method: "DELETE",
            body: JSON.stringify(data),
        });
    },

    testerLogin: () => {
        return apiRequest("/api/auth/tester-login", {
            method: "POST",
        });
    },

};


export const wordsApi = {

    addWord: (data: { text: string; translation: string; exampleSentence: string; sentenceTranslation: string; type: string }) => {
        return apiRequest("/api/words", {
            method: "POST",
            body: JSON.stringify(data),
        });
    },

    getWords: (params: {
        limit?: number; skip?: number; type?: string; favoriteFilter?: string; unknownFilter?: string; searchTerm?: string;
    } = {}) => {
        const { limit = 20, skip = 0, type = "", favoriteFilter = "", unknownFilter = "", searchTerm = "", } = params;
        const query = new URLSearchParams({
            limit: String(limit),
            skip: String(skip),
            type,
            favoriteFilter,
            unknownFilter,
            search: searchTerm,
        });
        return apiRequest(`/api/words?${query.toString()}`, { method: "GET" });
    },

    addtoFavorites: (wordId: string) => {
        return apiRequest(`/api/words/${wordId}/favorite`, {
            method: "POST",
        });
    },

    addtoUnknown: (wordId: string) => {
        return apiRequest(`/api/words/${wordId}/unknown`, {
            method: "POST",
        });
    },

    deleteWord: (wordId: string) => {
        return apiRequest(`/api/words/${wordId}`, {
            method: "DELETE",
        });
    },

    getLast7DaysStats: () => {
        return apiRequest("/api/words/stats/last7days", {
            method: "GET",
        });
    },

    getTypeStats: () => {
        return apiRequest("/api/words/stats/types", {
            method: "GET",
        });
    },

    getStreak: () => {
        return apiRequest("/api/words/stats/streak", {
            method: "GET",
        });
    },

    updateNote: (wordId: string, note: string) => {
        return apiRequest(`/api/words/${wordId}/note`, {
            method: "PATCH",
            body: JSON.stringify({ note }),
        });
    },
}


export const dictionaryApi = {

    analyzeWord: (word: string) => {
        return apiRequest("/api/dictionary/analyze", {
            method: "POST",
            body: JSON.stringify({ word }),
        });
    },
};


export const oxfordApi = {

    getWordsByCategory: (categoryId: number) => {
        return apiRequest(`/api/oxford/category/${categoryId}`, {
            method: "GET",
        });
    },

    updateWordNote: (wordId: string, userNotes: string) => {
        return apiRequest(`/api/oxford/${wordId}/note`, {
            method: "PATCH",
            body: JSON.stringify({ userNotes }),
        });
    },

    updateWordStatus: (wordId: string, status: "new" | "learning" | "mastered") => {
        return apiRequest(`/api/oxford/${wordId}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status }),
        });
    },

    getStats: () => {
        return apiRequest("/api/oxford/stats", {
            method: "GET",
        });
    },

    getAiSummary: (wordId: string) => {
        return apiRequest(`/api/oxford/${wordId}/ai-summary`, {
            method: "GET",
        });
    },
};


export const grammarApi = {

    getAllGrammars: (params: { category?: string; search?: string } = {}) => {
        const { category = "", search = "" } = params;
        return apiRequest(`/api/grammar?category=${category}&search=${search}`, {
            method: "GET",
        });
    },

    getGlobalGrammars: () => {
        return apiRequest("/api/grammar/global", {
            method: "GET",
        });
    },

    getGrammarById: (id: string) => {
        return apiRequest(`/api/grammar/${id}`, {
            method: "GET",
        });
    },

    getCategories: () => {
        return apiRequest("/api/grammar/categories", {
            method: "GET",
        });
    },

    togglePin: (id: string) => {
        return apiRequest(`/api/grammar/${id}/toggle-pin`, {
            method: "POST",
        });
    },

    createGrammar: (data: {
        category: string;
        title: string;
        description?: string;
        formula?: string;
        rules?: string;
        notes?: string;
        examples?: Array<{ en: string; tr: string }>;
    }) => {
        return apiRequest("/api/grammar", {
            method: "POST",
            body: JSON.stringify(data),
        });
    },

    updateGrammar: (id: string, data: {
        category?: string;
        title?: string;
        description?: string;
        formula?: string;
        rules?: string;
        notes?: string;
        examples?: Array<{ en: string; tr: string }>;
    }) => {
        return apiRequest(`/api/grammar/${id}`, {
            method: "PUT",
            body: JSON.stringify(data),
        });
    },

    deleteCategory: (categoryName: string) => {
        return apiRequest("/api/grammar/categories", {
            method: "DELETE",
            body: JSON.stringify({ categoryName }),
        });
    },

    deleteGrammar: (id: string) => {
        return apiRequest(`/api/grammar/${id}`, {
            method: "DELETE",
        });
    },
};


export const quizApi = {

    getUserWords: () =>
        apiRequest("/api/quiz/user", {
            method: "GET",
        }),

    getGlobalWords: (level?: string, category?: string, type?: string) => {
        const params = new URLSearchParams();
        if (level) params.set("level", level);
        if (category) params.set("category", category);
        if (type) params.set("type", type);
        const qs = params.toString();
        return apiRequest(`/api/quiz/global${qs ? `?${qs}` : ""}`, {
            method: "GET",
        });
    },

    saveWord: (data: { word: string; translation: string; level?: string }) =>
        apiRequest("/api/quiz/save", {
            method: "POST",
            body: JSON.stringify(data),
        }),

};


export const phraseApi = {

    getPhrases: () =>
        apiRequest("/api/phrases", { method: "GET" }),

    createPhrase: (data: { question: string; answer: string; note?: string; tags?: string[] }) =>
        apiRequest("/api/phrases", {
            method: "POST",
            body: JSON.stringify(data),
        }),

    updatePhrase: (id: string, data: { question?: string; answer?: string; note?: string; tags?: string[] }) =>
        apiRequest(`/api/phrases/${id}`, {
            method: "PUT",
            body: JSON.stringify(data),
        }),

    deletePhrase: (id: string) =>
        apiRequest(`/api/phrases/${id}`, { method: "DELETE" }),

};

export type NoteCategory = "verbs" | "nouns" | "adjectives" | "adverbs" | "phrasalVerbs" | "idioms" | "phrases1" | "phrases2" | "other" | "mistakes" | "sentences";

export type LearnedCategory = "verbs" | "nouns" | "adjectives" | "adverbs" | "phrasalVerbs" | "idioms" | "other" | "mistakes";

export const notesApi = {

    getNotes: () =>
        apiRequest<{ notes: Record<NoteCategory, string>; learned: Record<LearnedCategory, string> }>("/api/notes", { method: "GET" }),

    updateNote: (category: NoteCategory, text: string, learned?: string) =>
        apiRequest<{ category: NoteCategory; text: string; learned?: string }>(`/api/notes/${category}`, {
            method: "PUT",
            body: JSON.stringify(learned === undefined ? { text } : { text, learned }),
        }),

};
