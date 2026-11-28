import Head from "next/head";
import SeoHead from "@/components/SeoHead";
import FlashcardHeader from "@/components/game/flashcard/FlashcardHeader";
import GameLayout from "@/components/game/GameLayout";

export default function FlashcardPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "İngilizce Flashcards | WordMashup",
    description:
      "İngilizce kelime kartlarıyla çalışın. Kartı çevirip kelimeyi ve anlamını pekiştirin, bildiğiniz ve bilmediğiniz kelimeleri takip edin.",
    url: "https://www.wordmashup.online/game/flashcard",
    isPartOf: {
      "@type": "WebSite",
      name: "WordMashup",
      url: "https://www.wordmashup.online",
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Ana Sayfa",
          item: "https://www.wordmashup.online",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Oyunlar",
          item: "https://www.wordmashup.online/game",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: "Flashcards",
          item: "https://www.wordmashup.online/game/flashcard",
        },
      ],
    },
  };

  return (
    <>
      <SeoHead
        title="İngilizce Flashcards"
        description="İngilizce kelime kartlarıyla çalışın. Kartı çevirip kelimeyi ve anlamını pekiştirin, bildiğiniz ve bilmediğiniz kelimeleri takip edin ve öğrenme sürecinizi hızlandırın."
        canonical="https://www.wordmashup.online/game/flashcard"
        ogType="website"
      />
      <Head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </Head>

      <GameLayout>
        <div className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-gray-900 relative pt-2 pb-6 sm:py-6 font-sans antialiased text-slate-900 dark:text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,rgba(0,0,0,0.04)_1px,transparent_1px)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:16px_16px] [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)]"
          />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <FlashcardHeader />
          </div>
        </div>
      </GameLayout>
    </>
  );
}
