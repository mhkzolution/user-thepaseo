"use client";

import { useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthContext } from "@/contexts/AuthContext";
import NewHomePage from "@/components/NewHomePage/page";
import Loading from "@/components/loading";

export default function HomeClient() {
  const { user, loading } = useContext(AuthContext);
  const router = useRouter();

  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (loading) return;
    let cancelled = false;

    const settle = async () => {
      const [{ initLiff }, destination] = await Promise.all([
        import("@/lib/liff-client"),
        import("@/lib/auth-destination"),
      ]);
      const ready = window.location.search ? await initLiff() : false;
      if (cancelled) return;

      const dest = destination.resolveAuthDestination({
        search: window.location.search,
        pathname: window.location.pathname,
        storage: localStorage,
        liffReady: ready,
      });

      if (dest !== "/") {
        if (user) {
          destination.consumeAuthDestination(localStorage);
          window.location.replace(dest);
          return;
        }
        router.replace(destination.loginUrlForPath(dest));
        return;
      }

      localStorage.removeItem(destination.LIFF_LOGIN_ATTEMPT_KEY);
      setChecked(true);

      if (!user) {
        router.replace("/auth/login");
      }
    };

    void settle();
    return () => {
      cancelled = true;
    };
  }, [user, loading, router]);

  if (!checked) return <Loading />;
  if (!user) return <Loading />;

  return <NewHomePage user={user} />;
}