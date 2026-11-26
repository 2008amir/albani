import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function useCurrentUserId() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setId(data.user?.id ?? null));
  }, []);
  return id;
}
