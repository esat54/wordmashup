import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { notesApi, NoteCategory } from "@/lib/api";

const CATEGORIES: { key: NoteCategory; label: string }[] = [
  { key: "verbs", label: "Fiiller" },
  { key: "nouns", label: "İsimler" },
  { key: "adjectives", label: "Sıfatlar" },
  { key: "adverbs", label: "Zarflar" },
  { key: "phrasalVerbs", label: "Phrasal Verbler" },
  { key: "phrases1", label: "Kalıplar 1" },
  { key: "phrases2", label: "Kalıplar 2" },
  { key: "other", label: "Diğer" },
];

type SaveStatus = "idle" | "saving" | "saved" | "error" | "offline";

interface NotesPageProps {
  user: { email: string };
}

function draftKey(email: string, category: NoteCategory) {
  return `notes-draft:${email}:${category}`;
}

export default function NotesPage({ user }: NotesPageProps) {
  const [activeCategory, setActiveCategory] = useState<NoteCategory>("verbs");
  const [texts, setTexts] = useState<Record<NoteCategory, string>>({
    verbs: "", nouns: "", adjectives: "", adverbs: "",
    phrasalVerbs: "", phrases1: "", phrases2: "", other: "",
  });
  const [statuses, setStatuses] = useState<Record<NoteCategory, SaveStatus>>({
    verbs: "idle", nouns: "idle", adjectives: "idle", adverbs: "idle",
    phrasalVerbs: "idle", phrases1: "idle", phrases2: "idle", other: "idle",
  });
  const [loading, setLoading] = useState(true);

  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const requestSeq = useRef<Record<string, number>>({});
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mirrorRef = useRef<HTMLTextAreaElement>(null);
  const didUserInitiateSwitch = useRef(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await notesApi.getNotes();
        if (cancelled) return;

        const serverNotes = res.notes;
        const merged: Record<NoteCategory, string> = { ...serverNotes };

        CATEGORIES.forEach(({ key }) => {
          try {
            const draft = localStorage.getItem(draftKey(user.email, key));
            if (draft !== null && draft !== serverNotes[key]) {
              merged[key] = draft;
            }
          } catch {
            // localStorage erişilemiyorsa (gizli sekme vb.) sunucu metnini kullan
          }
        });

        setTexts(merged);
      } catch (e) {
        console.error("Notlar yüklenemedi:", e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user.email]);

  useEffect(() => {
    if (didUserInitiateSwitch.current && textareaRef.current) {
      const el = textareaRef.current;
      // Sayfayı her kategori değişiminde en üste al; aksi halde önceki kategoride
      // aşağıda kalınmışsa, imleç metnin sonuna taşınırken tarayıcı sayfayı
      // otomatik olarak aşağı kaydırıyordu (uzun metinlerde "en aşağıya kayma").
      window.scrollTo({ top: 0, behavior: "auto" });
      el.focus({ preventScroll: true });
      el.setSelectionRange(0, 0);
    }
    didUserInitiateSwitch.current = false;
  }, [activeCategory]);

  // Textarea yüksekliğini içeriğe göre otomatik ayarla (iç scrollbar olmadan).
  // Gerçek (görünen) textarea'nın height'ı doğrudan "auto" yapılmıyor — bu, yazarken
  // kutunun küçülüp büyümesine ve görünür bir "zıplama"ya sebep oluyordu. Bunun yerine
  // görünmez bir aynı (mirror) textarea üzerinden doğru yükseklik ölçülüp tek seferde uygulanıyor.
  useLayoutEffect(() => {
    const mirror = mirrorRef.current;
    const real = textareaRef.current;
    if (!mirror || !real) return;
    mirror.style.height = "0px";
    const measuredHeight = mirror.scrollHeight;
    real.style.height = `${measuredHeight}px`;
  }, [texts[activeCategory], activeCategory, loading]);

  const saveToDraft = (category: NoteCategory, value: string) => {
    try {
      localStorage.setItem(draftKey(user.email, category), value);
    } catch {
      // yazılamazsa sessiz geç, metin yine de ekranda ve state'te kalır
    }
  };

  const clearDraft = (category: NoteCategory) => {
    try {
      localStorage.removeItem(draftKey(user.email, category));
    } catch {
      // yoksay
    }
  };

  const persist = (category: NoteCategory, value: string) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setStatuses((prev) => ({ ...prev, [category]: "offline" }));
      return;
    }

    const seq = (requestSeq.current[category] || 0) + 1;
    requestSeq.current[category] = seq;
    setStatuses((prev) => ({ ...prev, [category]: "saving" }));

    notesApi.updateNote(category, value)
      .then(() => {
        if (requestSeq.current[category] !== seq) return;
        clearDraft(category);
        setStatuses((prev) => ({ ...prev, [category]: "saved" }));
      })
      .catch((e) => {
        console.error("Not kaydedilemedi:", e);
        if (requestSeq.current[category] !== seq) return;
        setStatuses((prev) => ({ ...prev, [category]: "error" }));
      });
  };

  const scheduleSave = (category: NoteCategory, value: string) => {
    if (saveTimers.current[category]) clearTimeout(saveTimers.current[category]);
    saveTimers.current[category] = setTimeout(() => persist(category, value), 700);
  };

  const handleChange = (category: NoteCategory, value: string) => {
    setTexts((prev) => ({ ...prev, [category]: value }));
    saveToDraft(category, value);
    scheduleSave(category, value);
  };

  useEffect(() => {
    const retryUnsaved = () => {
      CATEGORIES.forEach(({ key }) => {
        let draft: string | null = null;
        try {
          draft = localStorage.getItem(draftKey(user.email, key));
        } catch {
          return;
        }
        if (draft !== null) {
          persist(key, draft);
        }
      });
    };

    window.addEventListener("online", retryUnsaved);
    return () => window.removeEventListener("online", retryUnsaved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.email]);

  const statusLabel: Record<SaveStatus, string> = {
    idle: "",
    saving: "Kaydediliyor…",
    saved: "Kaydedildi",
    error: "Kayıt başarısız",
    offline: "Çevrimdışı — bağlantı gelince kaydedilecek",
  };

  const statusColor: Record<SaveStatus, string> = {
    idle: "text-gray-400 dark:text-gray-500",
    saving: "text-gray-400 dark:text-gray-500",
    saved: "text-green-600 dark:text-green-400",
    error: "text-red-600 dark:text-red-400",
    offline: "text-amber-600 dark:text-amber-400",
  };

  const activeStatus = statuses[activeCategory];

  return (
    <div className="max-w-7xl mx-auto space-y-3 antialiased">
      {/*
        Sticky kategori menüsü.
        Ana header ile menü arasındaki boşluk, main'in üst padding'i (p-4/sm:p-6/lg:p-7) yüzünden
        menü-textarea arasındaki boşluktan (space-y-3 = 12px) daha büyük oluyordu. Negatif margin ile
        bu fark telafi edilip boşluk 12px'e eşitleniyor; "top" değeri de (header yüksekliği + 12px)
        olacak şekilde güncellendi ki menü scroll başlar başlamaz zaten "stuck" konumunda olsun ve
        kaydırma esnasında yukarı/aşağı kayan bir ara hareket olmasın.
      */}
      <div className="sticky top-[108px] lg:top-[92px] -mt-1 sm:-mt-3 lg:-mt-4 z-40 flex items-center gap-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-1.5">
        <div className="flex gap-1 overflow-x-auto flex-1">
          {CATEGORIES.map(({ key, label }) => {
            const isActive = activeCategory === key;
            return (
              <button
                key={key}
                onClick={() => {
                  didUserInitiateSwitch.current = true;
                  setActiveCategory(key);
                }}
                className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                    : "text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <div className={`flex-shrink-0 pr-2 text-xs font-medium whitespace-nowrap hidden sm:block ${statusColor[activeStatus]}`}>
          {statusLabel[activeStatus]}
        </div>
      </div>

      {/* Mobilde durum göstergesi (menünün altında, taşmayı önlemek için) */}
      <div className={`sm:hidden text-xs font-medium px-1 h-4 ${statusColor[activeStatus]}`}>
        {statusLabel[activeStatus]}
      </div>

      {/* Not alanı */}
      {loading ? (
        <div className="min-h-[50vh] rounded-lg bg-gray-100 dark:bg-gray-800 animate-pulse" />
      ) : (
        <div className="relative">
          {/* Görünmez ölçüm kutusu: yükseklik hesaplaması burada yapılır, gerçek textarea hiçbir zaman "auto"ya resetlenmez */}
          <textarea
            ref={mirrorRef}
            value={texts[activeCategory]}
            readOnly
            tabIndex={-1}
            aria-hidden="true"
            className="invisible absolute top-0 left-0 -z-10 w-full overflow-hidden resize-none text-sm leading-relaxed border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-3.5"
          />
          <textarea
            ref={textareaRef}
            value={texts[activeCategory]}
            onChange={(e) => handleChange(activeCategory, e.target.value)}
            placeholder={`${CATEGORIES.find((c) => c.key === activeCategory)?.label} ile ilgili kelimelerini buraya not al...`}
            className="w-full min-h-[50vh] overflow-hidden resize-none text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-3.5 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-400 dark:focus:ring-blue-600 focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500 transition-colors"
          />
        </div>
      )}
    </div>
  );
}
