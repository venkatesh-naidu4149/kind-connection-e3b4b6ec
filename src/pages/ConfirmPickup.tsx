import { useState } from "react";
import { useLocation, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Recycle,
  CheckCircle,
  ArrowLeft,
  Receipt,
  MapPin,
  CalendarDays,
  User,
  Package,
  Copy,
} from "lucide-react";
import { toast } from "sonner";

// Fee schedule per kg by category name (fallback $2/kg)
const FEE_PER_KG: Record<string, number> = {
  Plastic: 1.5,
  Organic: 1.0,
  Metal: 3.0,
  "E-Waste": 5.0,
  Glass: 2.0,
};

interface WasteItem {
  categoryId: string;
  categoryName: string;
  quantity: number;
}

interface ConfirmPickupState {
  items: WasteItem[];
  collectorId: string;
  collectorName: string;
  pickupDay: string;
  pickupTime: string;
  scheduleId: string;
}

const ConfirmPickup = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as ConfirmPickupState | null;

  const [address, setAddress] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [requestId, setRequestId] = useState<string | null>(null);

  if (!state || !state.items?.length) {
    return <Navigate to="/" replace />;
  }

  const { items, collectorName, pickupDay, pickupTime } = state;

  const totalQuantity = items.reduce((s, i) => s + i.quantity, 0);

  const itemFees = items.map((item) => {
    const rate = FEE_PER_KG[item.categoryName] ?? 2.0;
    return { ...item, rate, fee: +(item.quantity * rate).toFixed(2) };
  });

  const totalFee = itemFees.reduce((s, i) => s + i.fee, 0);

  // We save one waste_request per primary category (largest quantity)
  const primaryItem = [...items].sort((a, b) => b.quantity - a.quantity)[0];

  const confirmMutation = useMutation({
    mutationFn: async () => {
      if (!address.trim()) throw new Error("Please enter a pickup address.");
      if (address.trim().length > 500) throw new Error("Address is too long.");

      const { data, error } = await supabase
        .from("waste_requests")
        .insert({
          user_id: user!.id,
          category_id: primaryItem.categoryId,
          address: address.trim(),
          description: items
            .map((i) => `${i.categoryName}: ${i.quantity} kg`)
            .join(", "),
          collector_id: state.collectorId,
          status: "pending" as const,
        })
        .select("id")
        .single();

      if (error) throw error;
      return data.id;
    },
    onSuccess: (id) => {
      setRequestId(id);
      setConfirmed(true);
      toast.success("🚛 Pickup request confirmed!");
    },
    onError: (err: any) => toast.error(err.message),
  });

  const copyId = () => {
    if (requestId) {
      navigator.clipboard.writeText(requestId);
      toast.success("Request ID copied!");
    }
  };

  // ─── Receipt View ───
  if (confirmed && requestId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-lg">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <CheckCircle size={36} className="text-primary" />
            </div>
            <h2 className="text-2xl font-bold text-card-foreground">
              Pickup Request Confirmed
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Your waste pickup has been scheduled successfully.
            </p>
          </div>

          {/* Receipt */}
          <div className="rounded-xl border border-border bg-secondary/30 p-5">
            <div className="mb-4 flex items-center gap-2">
              <Receipt size={18} className="text-primary" />
              <span className="text-sm font-semibold text-card-foreground">
                Request Receipt
              </span>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Request ID</span>
                <button
                  onClick={copyId}
                  className="flex items-center gap-1 font-mono text-xs text-primary hover:underline"
                >
                  {requestId.slice(0, 8)}… <Copy size={12} />
                </button>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
                  Pending
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Collector</span>
                <span className="font-medium text-card-foreground">{collectorName}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Pickup Day</span>
                <span className="font-medium text-card-foreground">{pickupDay}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Pickup Time</span>
                <span className="font-medium text-card-foreground">{pickupTime}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Address</span>
                <span className="max-w-[180px] truncate text-right font-medium text-card-foreground">
                  {address}
                </span>
              </div>

              <hr className="border-border" />

              {itemFees.map((item) => (
                <div key={item.categoryId} className="flex justify-between">
                  <span className="text-muted-foreground">
                    {item.categoryName} ({item.quantity} kg)
                  </span>
                  <span className="font-medium text-card-foreground">
                    ${item.fee.toFixed(2)}
                  </span>
                </div>
              ))}

              <hr className="border-border" />

              <div className="flex justify-between text-base font-bold">
                <span className="text-card-foreground">Total Fee</span>
                <span className="text-primary">${totalFee.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => navigate("/")}
            >
              <ArrowLeft size={16} /> Home
            </Button>
            <Button className="flex-1" onClick={() => navigate("/dashboard")}>
              View Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Confirmation View ───
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 shadow-lg">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} /> Back
        </button>

        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Recycle size={24} className="text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-card-foreground">
              Confirm Pickup Request
            </h2>
            <p className="text-sm text-muted-foreground">
              Review your details before confirming.
            </p>
          </div>
        </div>

        {/* Schedule info */}
        <div className="mb-6 space-y-2 rounded-lg bg-secondary/50 p-4 text-sm">
          <div className="flex items-center gap-2">
            <User size={14} className="text-primary" />
            <span className="text-muted-foreground">Collector:</span>
            <span className="font-medium text-card-foreground">{collectorName}</span>
          </div>
          <div className="flex items-center gap-2">
            <CalendarDays size={14} className="text-primary" />
            <span className="text-muted-foreground">Pickup Day:</span>
            <span className="font-medium text-card-foreground">{pickupDay}</span>
          </div>
          <div className="flex items-center gap-2">
            <Package size={14} className="text-primary" />
            <span className="text-muted-foreground">Pickup Time:</span>
            <span className="font-medium text-card-foreground">{pickupTime}</span>
          </div>
        </div>

        {/* Waste items & fees */}
        <div className="mb-6">
          <h3 className="mb-3 text-sm font-semibold text-card-foreground">
            Selected Waste Types
          </h3>
          <div className="space-y-2">
            {itemFees.map((item) => (
              <div
                key={item.categoryId}
                className="flex items-center justify-between rounded-lg border border-border bg-background p-3"
              >
                <div>
                  <p className="text-sm font-medium text-card-foreground">
                    {item.categoryName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.quantity} kg × ${item.rate.toFixed(2)}/kg
                  </p>
                </div>
                <span className="text-sm font-semibold text-card-foreground">
                  ${item.fee.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between rounded-lg bg-primary/5 p-3">
            <span className="text-sm font-semibold text-card-foreground">
              Service Fee Total
            </span>
            <span className="text-lg font-bold text-primary">
              ${totalFee.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Address */}
        <div className="mb-6 space-y-2">
          <Label className="flex items-center gap-1">
            <MapPin size={14} className="text-primary" /> Pickup Address
          </Label>
          <Input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Enter your pickup address"
            maxLength={500}
          />
        </div>

        <Button
          className="w-full"
          size="lg"
          disabled={!address.trim() || confirmMutation.isPending}
          onClick={() => confirmMutation.mutate()}
        >
          {confirmMutation.isPending ? "Confirming…" : "Confirm Pickup Request"}
        </Button>
      </div>
    </div>
  );
};

export default ConfirmPickup;
