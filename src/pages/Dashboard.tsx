import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Recycle, LogOut, Plus, Clock, CheckCircle, CalendarClock, X } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useStatusSimulation } from "@/hooks/useStatusSimulation";

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");

  // Fetch waste categories
  const { data: categories } = useQuery({
    queryKey: ["waste_categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("waste_categories").select("*");
      if (error) throw error;
      return data;
    },
  });

  // Fetch user's requests with real-time
  const { data: requests } = useQuery({
    queryKey: ["waste_requests", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("waste_requests")
        .select("*, waste_categories(name, icon)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Background status simulation
  useStatusSimulation(requests, queryClient);

  // Create request mutation
  const createRequest = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("waste_requests").insert({
        user_id: user!.id,
        category_id: categoryId,
        address,
        description,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["waste_requests"] });
      setShowForm(false);
      setCategoryId("");
      setAddress("");
      setDescription("");
      // Mock notification
      toast.success("🚛 Pickup request submitted!", {
        description: "You'll be notified when a collector accepts your request.",
      });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const statusIcon = (status: string) => {
    switch (status) {
      case "pending": return <Clock size={16} className="text-accent" />;
      case "scheduled": return <CalendarClock size={16} className="text-eco-sky" />;
      case "completed": return <CheckCircle size={16} className="text-eco-leaf" />;
      default: return <X size={16} className="text-destructive" />;
    }
  };

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-accent/10 text-accent",
      scheduled: "bg-eco-sky/10 text-eco-sky",
      completed: "bg-eco-leaf/10 text-eco-leaf",
      cancelled: "bg-destructive/10 text-destructive",
    };
    return (
      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${colors[status] || ""}`}>
        {statusIcon(status)} {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-2 font-bold text-primary">
            <Recycle size={24} />
            <span className="text-lg">EcoDispose</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground md:block">{user?.email}</span>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut size={16} /> Sign Out
            </Button>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-5xl px-6 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground">Manage your waste pickup requests</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus size={16} /> New Request
          </Button>
        </div>

        {/* Create Request Form */}
        {showForm && (
          <div className="mb-8 rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold text-card-foreground">New Pickup Request</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Waste Category</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Pickup Address</Label>
                <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="123 Main St" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Description (optional)</Label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the waste..." rows={3} />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button onClick={() => createRequest.mutate()} disabled={!categoryId || !address || createRequest.isPending}>
                {createRequest.isPending ? "Submitting..." : "Submit Request"}
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: "Total Requests", value: requests?.length ?? 0 },
            { label: "Pending", value: requests?.filter((r) => r.status === "pending").length ?? 0 },
            { label: "Scheduled", value: requests?.filter((r) => r.status === "scheduled").length ?? 0 },
            { label: "Completed", value: requests?.filter((r) => r.status === "completed").length ?? 0 },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-border bg-card p-4">
              <div className="text-2xl font-bold text-foreground">{stat.value}</div>
              <div className="text-sm text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Requests List */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Your Requests</h2>
          {(!requests || requests.length === 0) ? (
            <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
              No pickup requests yet. Click "New Request" to create one.
            </div>
          ) : (
            requests.map((req) => (
              <div key={req.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-card-foreground">
                      {(req as any).waste_categories?.name ?? "Unknown"}
                    </span>
                    {statusBadge(req.status)}
                  </div>
                  <p className="mt-1 truncate text-sm text-muted-foreground">{req.address}</p>
                  {req.description && <p className="mt-0.5 truncate text-xs text-muted-foreground">{req.description}</p>}
                </div>
                <div className="ml-4 text-right text-xs text-muted-foreground">
                  {new Date(req.created_at).toLocaleDateString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
