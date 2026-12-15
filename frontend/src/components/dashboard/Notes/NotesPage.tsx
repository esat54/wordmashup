import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ClipboardEvent, KeyboardEvent, MouseEvent, TextareaHTMLAttributes } from "react";
import { CheckCircle2, Undo2 } from "lucide-react";
import { useRouter } from "next/router";
import { notesApi, NoteCategory } from "@/lib/api";

const CATEGORIES: { key: NoteCategory; label: string; slug: string }[] = [
  { key: "verbs", label: "Fiiller", slug: "verbs" },
  { key: "nouns", label: "İsimler", slug: "nouns" },
  { key: "adjectives", label: "Sıfatlar", slug: "adjectives" },
  { key: "adverbs", label: "Zarflar", slug: "adverbs" },
  { key: "phrasalVerbs", label: "Phrasal Verbler", slug: "phrasal-verbs" },
  { key: "idioms", label: "Idioms", slug: "idioms" },
  { key: "phrases1", label: "Kalıplar 1", slug: "phrases-1" },
  { key: "phrases2", label: "Kalıplar 2", slug: "phrases-2" },
  { key: "other", label: "Diğer", slug: "others" },
  { key: "mistakes", label: "Hatalar", slug: "mistakes" },
  { key: "sentences", label: "Cümleler", slug: "sentences" },
];

export const NOTE_CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug);

export function categoryFromSlug(slug: string | undefined): NoteCategory | null {
  return CATEGORIES.find((c) => c.slug === slug)?.key ?? null;
}

type SaveStatus = "idle" | "saving" | "saved" | "error" | "offline";

interface NotesPageProps {
  user: { email: string };
}

function draftKey(email: string, category: NoteCategory) {
  return `notes-draft:${email}:${category}`;
}

function learnedDraftKey(email: string, category: NoteCategory) {
  return `notes-learned-draft:${email}:${category}`;
}

type NoteRow = { left: string; right: string };

const LEGACY_GAP = /^(\S.*?) {3,}(\S.*)$/;

function parseRows(text: string): NoteRow[] {
  return text.split("\n").map((line) => {
    const tab = line.indexOf("\t");
    if (tab !== -1) return { left: line.slice(0, tab), right: line.slice(tab + 1) };
    const legacy = LEGACY_GAP.exec(line);
    if (legacy) return { left: legacy[1], right: legacy[2] };
    return { left: line, right: "" };
  });
}

function serializeRows(rows: NoteRow[]): string {
  return rows
    .map(({ left, right }) => (right || / {3,}/.test(left) ? `${left}\t${right}` : left))
    .join("\n");
}

const toSingleLine = (value: string) => value.replace(/[\t\r\n]+/g, " ");
const joinText = (a: string, b: string) => (a && b ? `${a} ${b}` : a || b);

type FieldSide = "left" | "right";

const EXAMPLE_CATEGORIES = new Set<NoteCategory>(["verbs", "nouns", "adjectives", "adverbs", "phrasalVerbs", "idioms", "other", "mistakes"]);
const ROW_CATEGORIES = new Set<NoteCategory>([...EXAMPLE_CATEGORIES, "sentences"]);

const SKELETON_ROWS: [number, number][] = [
  [55, 70], [40, 0], [65, 0], [45, 80], [50, 0], [60, 0], [35, 55], [55, 0], [45, 0], [62, 65],
];

const FIELD_TEXT = "text-sm leading-relaxed";

interface AutoGrowFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
  fieldRef: (el: HTMLTextAreaElement | null) => void;
  boxClassName: string;
}

function AutoGrowField({ value, fieldRef, boxClassName, className = "", ...rest }: AutoGrowFieldProps) {
  return (
    <div className="grid min-w-0">
      <div
        aria-hidden="true"
        className={`invisible col-start-1 row-start-1 whitespace-pre-wrap break-words ${FIELD_TEXT} ${boxClassName}`}
      >
        {value + " "}
      </div>
      <textarea
        ref={fieldRef}
        rows={1}
        value={value}
        className={`col-start-1 row-start-1 w-full resize-none overflow-hidden whitespace-pre-wrap break-words ${FIELD_TEXT} ${boxClassName} ${className}`}
        {...rest}
      />
    </div>
  );
}

export default function NotesPage({ user }: NotesPageProps) {
  const router = useRouter();
  const routeSlug = Array.isArray(router.query.category) ? router.query.category[0] : router.query.category;
  const routeCategory = categoryFromSlug(routeSlug) ?? "verbs";
  const [activeCategory, setActiveCategory] = useState<NoteCategory>(routeCategory);

  useEffect(() => {
    setActiveCategory(routeCategory);
  }, [routeCategory]);
  const [texts, setTexts] = useState<Record<NoteCategory, string>>({
    verbs: "", nouns: "", adjectives: "", adverbs: "",
    phrasalVerbs: "", idioms: "", phrases1: "", phrases2: "", other: "", mistakes: "", sentences: "",
  });
  const [statuses, setStatuses] = useState<Record<NoteCategory, SaveStatus>>({
    verbs: "idle", nouns: "idle", adjectives: "idle", adverbs: "idle",
    phrasalVerbs: "idle", idioms: "idle", phrases1: "idle", phrases2: "idle", other: "idle", mistakes: "idle", sentences: "idle",
  });
  const [learned, setLearned] = useState<Record<NoteCategory, string>>({
    verbs: "", nouns: "", adjectives: "", adverbs: "",
    phrasalVerbs: "", idioms: "", phrases1: "", phrases2: "", other: "", mistakes: "", sentences: "",
  });
  const [loading, setLoading] = useState(true);

  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const requestSeq = useRef<Record<string, number>>({});
  const leftRefs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const rightRefs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const pendingFocus = useRef<{ index: number; side: FieldSide; pos: number } | null>(null);
  const didUserInitiateSwitch = useRef(false);
  const textsRef = useRef(texts);
  textsRef.current = texts;
  const learnedRef = useRef(learned);
  learnedRef.current = learned;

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

        ROW_CATEGORIES.forEach((key) => {
          merged[key] = merged[key].split("\n").filter((line) => line.trim() !== "").join("\n");
        });

        const mergedLearned: Record<NoteCategory, string> = {
          verbs: "", nouns: "", adjectives: "", adverbs: "",
          phrasalVerbs: "", idioms: "", phrases1: "", phrases2: "", other: "", mistakes: "", sentences: "",
        };
        EXAMPLE_CATEGORIES.forEach((key) => {
          mergedLearned[key] = res.learned?.[key as keyof typeof res.learned] || "";
          try {
            const draft = localStorage.getItem(learnedDraftKey(user.email, key));
            if (draft !== null) mergedLearned[key] = draft;
          } catch {
          }
        });

        setTexts(merged);
        setLearned(mergedLearned);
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
    if (didUserInitiateSwitch.current && leftRefs.current[0]) {
      const el = leftRefs.current[0];
      // Sayfayı her kategori değişiminde en üste al; aksi halde önceki kategoride
      // aşağıda kalınmışsa, imleç metnin sonuna taşınırken tarayıcı sayfayı
      // otomatik olarak aşağı kaydırıyordu (uzun metinlerde "en aşağıya kayma").
      window.scrollTo({ top: 0, behavior: "auto" });
      el.focus({ preventScroll: true });
      el.setSelectionRange(0, 0);
    }
    didUserInitiateSwitch.current = false;
  }, [activeCategory]);

  const hasExamples = ROW_CATEGORIES.has(activeCategory);
  const isMistakes = activeCategory === "mistakes";
  const isSentences = activeCategory === "sentences";
  const rowGrid = isSentences
    ? ""
    : isMistakes
      ? "sm:grid sm:grid-cols-2 sm:gap-x-3 sm:items-stretch"
      : "sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-x-4 sm:items-start";
  const wrongCell = "rounded-md px-2 py-1 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-400 dark:border-red-500";
  const rightCell = "rounded-md px-2 py-1 mt-1 sm:mt-0 bg-green-50 dark:bg-green-900/20 border-l-4 border-green-400 dark:border-green-500";
  const sentenceCell = "rounded-md px-2 py-1 bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-400 dark:border-blue-500";
  const rows = useMemo(() => {
    const parsed = parseRows(texts[activeCategory]);
    return activeCategory === "sentences" ? parsed.map((r) => ({ left: joinText(r.left, r.right), right: "" })) : parsed;
  }, [texts, activeCategory]);
  const [openRow, setOpenRow] = useState<number | null>(null);

  const focusField = (index: number, side: FieldSide, pos: number) => {
    const el = (side === "left" ? leftRefs : rightRefs).current[index];
    if (!el) return;
    const caret = Math.min(pos, el.value.length);
    el.focus();
    el.setSelectionRange(caret, caret);
  };

  useLayoutEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;
    focusField(pending.index, pending.side, pending.pos);
  }, [texts, openRow]);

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
      localStorage.removeItem(learnedDraftKey(user.email, category));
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

    notesApi.updateNote(category, value, EXAMPLE_CATEGORIES.has(category) ? learnedRef.current[category] : undefined)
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

  const setLearnedFor = (category: NoteCategory, value: string) => {
    learnedRef.current = { ...learnedRef.current, [category]: value };
    setLearned(learnedRef.current);
    try {
      localStorage.setItem(learnedDraftKey(user.email, category), value);
    } catch {
    }
  };

  const learnedRows = useMemo(
    () => parseRows(learned[activeCategory]).filter((r) => r.left.trim() !== "" || r.right.trim() !== ""),
    [learned, activeCategory]
  );

  const markLearned = (index: number) => {
    setOpenRow(null);
    setLearnedFor(activeCategory, serializeRows([rows[index], ...learnedRows]));
    commitRows(rows.filter((_, k) => k !== index));
  };

  const restoreLearned = (index: number) => {
    const contentRows = rows.filter((r) => r.left.trim() !== "" || r.right.trim() !== "");
    setLearnedFor(activeCategory, serializeRows(learnedRows.filter((_, k) => k !== index)));
    commitRows([...contentRows, learnedRows[index]]);
  };

  const commitRows = (next: NoteRow[], focus?: { index: number; side: FieldSide; pos: number }) => {
    if (focus) pendingFocus.current = focus;
    handleChange(activeCategory, serializeRows(next));
  };

  const updateRow = (index: number, patch: Partial<NoteRow>) => {
    const next = rows.slice();
    next[index] = { ...rows[index], ...patch };
    commitRows(next);
  };

  const isSingleLine = (el: HTMLTextAreaElement) =>
    el.clientHeight < parseFloat(getComputedStyle(el).lineHeight) * 1.5;

  const handleVerticalArrow = (e: KeyboardEvent<HTMLTextAreaElement>, index: number, side: FieldSide) => {
    const el = e.currentTarget;
    const up = e.key === "ArrowUp";
    const target = up ? index - 1 : index + 1;
    if (target < 0 || target >= rows.length) return;
    if (!isSingleLine(el) && el.selectionStart !== (up ? 0 : el.value.length)) return;
    e.preventDefault();
    const rightEl = rightRefs.current[target];
    const targetSide: FieldSide = side === "right" && rightEl && rightEl.offsetParent !== null ? "right" : "left";
    focusField(target, targetSide, el.selectionStart);
  };

  const handleLeftKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>, index: number) => {
    if (e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    const { selectionStart: start, selectionEnd: end, value } = el;
    const row = rows[index];
    const noModifiers = !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey;

    if (e.key === "Enter") {
      e.preventDefault();
      const next = rows.slice();
      const before = value.slice(0, start);
      if (before === "" && (value !== "" || row.right !== "")) {
        next.splice(index, 0, { left: "", right: "" });
      } else {
        next.splice(index, 1, { left: before, right: row.right }, { left: value.slice(end), right: "" });
      }
      commitRows(next, { index: index + 1, side: "left", pos: 0 });
    } else if (e.key === "Backspace" && start === 0 && end === 0 && index > 0) {
      e.preventDefault();
      const prev = rows[index - 1];
      const next = rows.slice();
      next.splice(index - 1, 2, { left: prev.left + row.left, right: joinText(prev.right, row.right) });
      commitRows(next, { index: index - 1, side: "left", pos: prev.left.length });
    } else if (e.key === "Delete" && start === value.length && end === value.length && index < rows.length - 1) {
      e.preventDefault();
      const following = rows[index + 1];
      const next = rows.slice();
      next.splice(index, 2, { left: row.left + following.left, right: joinText(row.right, following.right) });
      commitRows(next, { index, side: "left", pos: row.left.length });
    } else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && noModifiers && start === end) {
      handleVerticalArrow(e, index, "left");
    } else if (e.key === "Tab" && noModifiers && !isSentences && !row.right && row.left.trim() !== "") {
      e.preventDefault();
      pendingFocus.current = { index, side: "right", pos: 0 };
      setOpenRow(index);
    }
  };

  const handleRightKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>, index: number) => {
    if (e.nativeEvent.isComposing) return;
    const el = e.currentTarget;
    const noModifiers = !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey;

    if (e.key === "Enter") {
      e.preventDefault();
      const next = rows.slice();
      next.splice(index + 1, 0, { left: "", right: "" });
      commitRows(next, { index: index + 1, side: "left", pos: 0 });
    } else if (e.key === "Backspace" && el.value === "") {
      e.preventDefault();
      focusField(index, "left", rows[index].left.length);
    } else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && noModifiers && el.selectionStart === el.selectionEnd) {
      handleVerticalArrow(e, index, "right");
    }
  };

  const handleLeftPaste = (e: ClipboardEvent<HTMLTextAreaElement>, index: number) => {
    const pasted = e.clipboardData.getData("text/plain");
    if (!/[\t\r\n]/.test(pasted)) return;
    e.preventDefault();
    const el = e.currentTarget;
    const before = el.value.slice(0, el.selectionStart);
    const after = el.value.slice(el.selectionEnd);
    const pastedRows = parseRows(pasted.replace(/\r\n?/g, "\n"));
    const last = pastedRows.length - 1;
    const inserted = pastedRows.map((p, k) => ({
      left: (k === 0 ? before : "") + p.left + (k === last ? after : ""),
      right: k === 0 ? joinText(rows[index].right, p.right) : p.right,
    }));
    const next = rows.slice();
    next.splice(index, 1, ...inserted);
    commitRows(next, {
      index: index + last,
      side: "left",
      pos: (last === 0 ? before.length : 0) + pastedRows[last].left.length,
    });
  };

  const handleEditorMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("textarea, button")) return;
    const rowEl = target.closest<HTMLElement>("[data-row]");
    const index = rowEl ? Number(rowEl.dataset.row) : rows.length - 1;
    e.preventDefault();
    focusField(index, "left", rows[index]?.left.length ?? 0);
  };

  useEffect(() => {
    const retryUnsaved = () => {
      CATEGORIES.forEach(({ key }) => {
        let draft: string | null = null;
        let learnedDraft: string | null = null;
        try {
          draft = localStorage.getItem(draftKey(user.email, key));
          learnedDraft = localStorage.getItem(learnedDraftKey(user.email, key));
        } catch {
          return;
        }
        if (draft !== null || learnedDraft !== null) {
          persist(key, draft ?? textsRef.current[key]);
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
          {CATEGORIES.map(({ key, label, slug }) => {
            const isActive = activeCategory === key;
            return (
              <button
                key={key}
                onClick={() => {
                  if (key === activeCategory) return;
                  didUserInitiateSwitch.current = true;
                  setActiveCategory(key);
                  router.push(`/dashboard/notes/${slug}`, undefined, { shallow: true, scroll: false });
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
        <div
          aria-busy="true"
          aria-label="Notlar yükleniyor"
          className="min-h-[50vh] space-y-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-3.5"
        >
          {SKELETON_ROWS.map(([left, right], i) => (
            <div
              key={i}
              className="-mx-4 pl-4 pr-12 h-[27px] flex items-center bg-gray-50 dark:bg-white/[0.03] sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-x-4"
            >
              <div className="h-3 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" style={{ width: `${left}%` }} />
              {right > 0 && (
                <div className="hidden sm:block h-3 rounded bg-gray-200/70 dark:bg-gray-700/60 animate-pulse" style={{ width: `${right}%` }} />
              )}
            </div>
          ))}
        </div>
      ) : !hasExamples ? (
        <AutoGrowField
          value={texts[activeCategory]}
          fieldRef={(el) => {
            leftRefs.current[0] = el;
          }}
          boxClassName="min-h-[50vh] border rounded-lg px-4 py-3.5"
          className="text-gray-900 dark:text-white bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 focus:outline-none placeholder-gray-400 dark:placeholder-gray-500 transition-colors"
          placeholder={`${CATEGORIES.find((c) => c.key === activeCategory)?.label} ile ilgili kelimelerini buraya not al...`}
          onChange={(e) => handleChange(activeCategory, e.target.value)}
        />
      ) : (
        <>
        <div
          onMouseDown={handleEditorMouseDown}
          className="min-h-[50vh] cursor-text space-y-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-3.5 transition-colors"
        >
          {isMistakes && (
            <div className="hidden sm:grid sm:grid-cols-2 sm:gap-x-3 -mx-4 pl-4 pr-12 text-xs font-bold uppercase tracking-wide">
              <span className="text-red-600 dark:text-red-400">Yanlış</span>
              <span className="text-green-600 dark:text-green-400">Doğru</span>
            </div>
          )}
          {rows.map((row, i) => {
            const rightVisibility = isMistakes || row.right || openRow === i ? "block" : "hidden";
            const hasContent = row.left.trim() !== "" || row.right.trim() !== "";

            return (
              <div
                key={i}
                data-row={i}
                className={`relative -mx-4 pl-4 ${isSentences ? "pr-4" : "pr-12"} ${isMistakes || isSentences ? "" : "bg-gray-50 dark:bg-white/[0.03]"} ${rowGrid}`}
              >
                <div className={isMistakes ? wrongCell : isSentences ? sentenceCell : ""}>
                <AutoGrowField
                  value={row.left}
                  fieldRef={(el) => {
                    leftRefs.current[i] = el;
                  }}
                  aria-label={`Satır ${i + 1}`}
                  boxClassName="border border-transparent px-0 py-px"
                  className={`bg-transparent focus:outline-none placeholder-gray-400 dark:placeholder-gray-500 ${isMistakes ? "text-red-700 dark:text-red-300" : isSentences ? "text-blue-800 dark:text-blue-200" : "text-gray-900 dark:text-white"}`}
                  placeholder={
                    isMistakes
                      ? "Yanlış söylediğin cümle..."
                      : isSentences
                        ? "Cümleni yaz..."
                        : rows.length === 1 && i === 0
                        ? `${CATEGORIES.find((c) => c.key === activeCategory)?.label} ile ilgili kelimelerini buraya not al...`
                        : undefined
                  }
                  onChange={(e) => updateRow(i, { left: toSingleLine(e.target.value) })}
                  onKeyDown={(e) => handleLeftKeyDown(e, i)}
                  onPaste={(e) => handleLeftPaste(e, i)}
                />
                </div>
                {!isSentences && (
                <div className={`${rightVisibility} ${isMistakes ? rightCell : "pl-3 sm:pl-0"}`}>
                  <AutoGrowField
                    value={row.right}
                    fieldRef={(el) => {
                      rightRefs.current[i] = el;
                    }}
                    aria-label={isMistakes ? `Satır ${i + 1} doğrusu` : `Satır ${i + 1} örnek cümle`}
                    boxClassName="border border-transparent px-0 py-px"
                    className={`bg-transparent focus:outline-none placeholder-gray-400 dark:placeholder-gray-500 ${isMistakes ? "text-green-700 dark:text-green-300" : "text-gray-700 dark:text-gray-300"}`}
                    placeholder={isMistakes ? "Doğrusu..." : "Örnek cümle..."}
                    onChange={(e) => updateRow(i, { right: toSingleLine(e.target.value) })}
                    onKeyDown={(e) => handleRightKeyDown(e, i)}
                    onBlur={(e) => {
                      if (e.currentTarget.value === "") setOpenRow((current) => (current === i ? null : current));
                    }}
                  />
                </div>
                )}
                {hasContent && !isSentences && (
                  <button
                    type="button"
                    onClick={() => markLearned(i)}
                    title="Öğrendim"
                    aria-label={`Satır ${i + 1}: öğrendim`}
                    className={`absolute right-3 ${isMistakes ? "top-[9px]" : "top-[5px]"} text-gray-300 dark:text-gray-600 hover:text-green-600 dark:hover:text-green-400 transition-colors`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {learnedRows.length > 0 && (
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-4 py-3.5">
            <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-3">
              Öğrendiklerim ({learnedRows.length})
            </h3>
            <div className="space-y-3">
              {learnedRows.map((row, j) => (
                <div
                  key={j}
                  className={`relative -mx-4 pl-4 pr-12 ${isMistakes ? "opacity-70" : "bg-gray-50 dark:bg-white/[0.03]"} ${rowGrid} ${FIELD_TEXT}`}
                >
                  <div className={`py-px border border-transparent whitespace-pre-wrap break-words text-gray-500 dark:text-gray-400 ${isMistakes ? `${wrongCell} line-through` : ""}`}>
                    {row.left}
                  </div>
                  {row.right && (
                    <div className={`${isMistakes ? rightCell : "pl-3 sm:pl-0"} py-px border border-transparent whitespace-pre-wrap break-words text-gray-400 dark:text-gray-500`}>
                      {row.right}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => restoreLearned(j)}
                    title="Listeye geri al"
                    aria-label={`${row.left}: listeye geri al`}
                    className="absolute right-3 top-[5px] text-gray-300 dark:text-gray-600 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    <Undo2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        </>
      )}
    </div>
  );
}
