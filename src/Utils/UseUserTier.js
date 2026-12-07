import { useEffect, useState } from "react";
import supabase from "../../supabase-client";
import { useAuth } from "../context/AuthContext";

export function useUserTier() {
  const { user } = useAuth();
  const [tier, setTier] = useState("free");
  const [loading, setLoading] = useState(true);

 useEffect(() => {
  if (!user) {
    setLoading(false);
    return;
  }

  async function fetchTier() {
    const { data, error } = await supabase
      .from("profiles")
      .select("user_tier")
      .eq("id", user.id)
      .single();
    if (error) console.error("Error fetching tier:", error);
    if (data) setTier(data.user_tier);
    setLoading(false);
  }

  fetchTier();

  const channel = supabase
    .channel(`tier-${user.id}-${crypto.randomUUID()}`)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${user.id}` },
      (payload) => setTier(payload.new.user_tier),
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
  }, [user]);

  const isPremium = tier === "premium" || tier === "lifetime";
  return { tier, isPremium, loading };
}