import type { GetServerSideProps } from "next";
import DashboardLayout from "@/components/dashboard/layout/DashboardLayout";
import NotesPage, { NOTE_CATEGORY_SLUGS } from "@/components/dashboard/Notes/NotesPage";
import SeoHead from "@/components/SeoHead";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/router";
import { useEffect } from "react";

export default function DashboardNotesCategoryPage() {
  const { isTester, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && isTester) {
      router.push("/dashboard");
    }
  }, [ready, isTester, router]);

  if (ready && isTester) return null;

  return (
    <>
      <SeoHead
        title="Kelime Notlarım"
        description="Yeni öğrendiğin kelimeleri kategorilere göre not al."
        noindex={true}
      />
      <DashboardLayout activePage="notes">
        {(user) => <NotesPage user={user} />}
      </DashboardLayout>
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const param = context.params?.category;
  const slug = Array.isArray(param) ? param[0] : param;

  if (!slug || !NOTE_CATEGORY_SLUGS.includes(slug)) {
    return { notFound: true };
  }

  return { props: {} };
};
