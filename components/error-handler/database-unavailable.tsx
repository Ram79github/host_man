"use client";

import { useRouter } from "next/navigation";
import { DatabaseError } from "@/lib/error-handler/errors";
import ErrorScreen from "./error-screen";

const databaseError = new DatabaseError(
  "Hostman can't reach its database right now. Check that your Neon project is active and that DATABASE_URL is correct, then try again.",
);

export default function DatabaseUnavailable() {
  const router = useRouter();

  return (
    <ErrorScreen
      error={databaseError}
      retry={() => router.refresh()}
    />
  );
}
