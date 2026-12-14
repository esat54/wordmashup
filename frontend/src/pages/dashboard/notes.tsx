import type { GetServerSideProps } from "next";

export default function DashboardNotesPage() {
  return null;
}

export const getServerSideProps: GetServerSideProps = async () => {
  return {
    redirect: { destination: "/dashboard/notes/verbs", permanent: false },
  };
};
