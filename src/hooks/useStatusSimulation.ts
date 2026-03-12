import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

type WasteRequest = {
  id: string;
  status: string;
  created_at: string;
};

/**
 * Background simulation: automatically transitions pickup status
 * Pending (10s) → Scheduled (15s) → Completed
 */
export const useStatusSimulation = (
  requests: WasteRequest[] | undefined,
  queryClient: QueryClient
) => {
  const timersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  useEffect(() => {
    if (!requests) return;

    requests.forEach((req) => {
      if (timersRef.current.has(req.id)) return;

      if (req.status === "pending") {
        const timer = setTimeout(async () => {
          const { error } = await supabase
            .from("waste_requests")
            .update({ status: "scheduled" as const, scheduled_at: new Date().toISOString() })
            .eq("id", req.id);
          if (!error) {
            toast.info("📅 Pickup scheduled!", { description: "A collector has been assigned to your request." });
            queryClient.invalidateQueries({ queryKey: ["waste_requests"] });
          }
          timersRef.current.delete(req.id);
        }, 10000);
        timersRef.current.set(req.id, timer);
      } else if (req.status === "scheduled") {
        const timer = setTimeout(async () => {
          const { error } = await supabase
            .from("waste_requests")
            .update({ status: "completed" as const, completed_at: new Date().toISOString() })
            .eq("id", req.id);
          if (!error) {
            toast.success("✅ Pickup completed!", { description: "Your waste has been collected successfully." });
            queryClient.invalidateQueries({ queryKey: ["waste_requests"] });
          }
          timersRef.current.delete(req.id);
        }, 15000);
        timersRef.current.set(req.id, timer);
      }
    });

    return () => {
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
    };
  }, [requests, queryClient]);
};
