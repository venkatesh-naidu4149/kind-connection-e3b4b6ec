import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Recycle, Leaf, Cpu, Wine, CircleDot, Package, X } from "lucide-react";
import { toast } from "sonner";

const ICON_MAP: Record<string, React.ElementType> = {
  Recycle,
  Leaf,
  Cpu,
  Wine,
  CircleDot,
};

interface WasteSelectionPanelProps {
  collectorId: string;
  collectorName: string;
  pickupDay: string;
  pickupTime: string;
  pickupCapacityKg: number;
  scheduleName: string;
  scheduleId: string;
  onClose: () => void;
}

interface WasteSelection {
  categoryId: string;
  quantity: number;
}

const WasteSelectionPanel = ({
  collectorId,
  collectorName,
  pickupDay,
  pickupTime,
  pickupCapacityKg,
  scheduleName,
  scheduleId,
  onClose,
}: WasteSelectionPanelProps) => {
  const navigate = useNavigate();
  const [selections, setSelections] = useState<Record<string, number>>({});
  const [selections, setSelections] = useState<Record<string, number>>({});

  // Fetch all waste categories
  const { data: allCategories } = useQuery({
    queryKey: ["waste_categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("waste_categories").select("*");
      if (error) throw error;
      return data;
    },
  });

  // Fetch which categories this collector accepts
  const { data: acceptedCategoryIds } = useQuery({
    queryKey: ["collector_categories", collectorId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("collector_categories")
        .select("category_id")
        .eq("collector_id", collectorId);
      if (error) throw error;
      return data.map((d) => d.category_id);
    },
    enabled: !!collectorId,
  });

  const acceptedSet = useMemo(
    () => new Set(acceptedCategoryIds ?? []),
    [acceptedCategoryIds]
  );

  // If no collector_categories rows exist, treat ALL categories as available
  const allAvailable = !acceptedCategoryIds || acceptedCategoryIds.length === 0;

  const totalQuantity = Object.values(selections).reduce((s, v) => s + v, 0);
  const remaining = pickupCapacityKg - totalQuantity;

  const toggleCategory = (catId: string) => {
    setSelections((prev) => {
      if (catId in prev) {
        const next = { ...prev };
        delete next[catId];
        return next;
      }
      return { ...prev, [catId]: 1 };
    });
  };

  const updateQuantity = (catId: string, raw: string) => {
    const val = raw === "" ? 0 : parseInt(raw, 10);
    if (isNaN(val) || val < 0) return;
    const otherTotal = totalQuantity - (selections[catId] ?? 0);
    const maxAllowed = pickupCapacityKg - otherTotal;
    const clamped = Math.min(val, maxAllowed, 9999);
    setSelections((prev) => ({ ...prev, [catId]: clamped }));
  };

  const handleSubmit = () => {
    const entries = Object.entries(selections).filter(([, qty]) => qty > 0);
    if (entries.length === 0) {
      toast.error("Please select at least one waste type and enter a quantity.");
      return;
    }

    const items = entries.map(([catId, qty]) => ({
      categoryId: catId,
      categoryName: allCategories?.find((c) => c.id === catId)?.name ?? "Unknown",
      quantity: qty,
    }));

    navigate("/confirm-pickup", {
      state: {
        items,
        collectorId,
        collectorName,
        pickupDay,
        pickupTime,
        scheduleId,
      },
    });
  };

  return (
    <div className="mt-6 rounded-xl border-2 border-primary/30 bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-card-foreground">
          Select Waste Types
        </h3>
        <button
          onClick={onClose}
          className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X size={20} />
        </button>
      </div>

      <p className="mb-1 text-sm text-muted-foreground">
        Pickup capacity:{" "}
        <span className="font-semibold text-foreground">{pickupCapacityKg} kg</span>
        {totalQuantity > 0 && (
          <> — Remaining: <span className="font-semibold text-primary">{remaining} kg</span></>
        )}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {allCategories?.map((cat) => {
          const isAvailable = allAvailable || acceptedSet.has(cat.id);
          const isSelected = cat.id in selections;
          const IconComp = ICON_MAP[cat.icon ?? ""] ?? Package;

          return (
            <div
              key={cat.id}
              onClick={() => isAvailable && toggleCategory(cat.id)}
              className={`rounded-lg border-2 p-4 transition-all ${
                !isAvailable
                  ? "cursor-not-allowed border-border bg-muted opacity-50"
                  : isSelected
                  ? "cursor-pointer border-primary bg-primary/5 shadow-sm"
                  : "cursor-pointer border-eco-leaf/60 bg-card hover:border-primary hover:shadow-sm"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    isAvailable ? "bg-primary/10" : "bg-muted"
                  }`}
                >
                  <IconComp
                    size={18}
                    className={isAvailable ? "text-primary" : "text-muted-foreground"}
                  />
                </div>
                <div className="flex-1">
                  <p
                    className={`text-sm font-semibold ${
                      isAvailable ? "text-card-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {cat.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {isAvailable ? "Available" : "Unavailable"}
                  </p>
                </div>
              </div>

              {isSelected && isAvailable && (
                <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                  <Label className="text-xs text-muted-foreground">
                    Quantity (kg)
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    max={remaining + (selections[cat.id] ?? 0)}
                    value={selections[cat.id] || ""}
                    onChange={(e) => updateQuantity(cat.id, e.target.value)}
                    placeholder="Enter kg"
                    className="mt-1 h-8 text-sm"
                  />
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Max: {remaining + (selections[cat.id] ?? 0)} kg
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {totalQuantity > 0 && (
        <div className="mt-6 flex items-center justify-between rounded-lg bg-secondary p-4">
          <div>
            <p className="text-sm font-semibold text-secondary-foreground">
              Total: {totalQuantity} kg
            </p>
            <p className="text-xs text-muted-foreground">
              {Object.keys(selections).length} type(s) selected
            </p>
          </div>
          <Button onClick={handleSubmit}>Confirm Selection</Button>
        </div>
      )}
    </div>
  );
};

export default WasteSelectionPanel;
