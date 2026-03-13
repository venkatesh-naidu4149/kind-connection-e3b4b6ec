import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Clock, MapPin, User, CalendarDays, CheckCircle } from "lucide-react";
import WasteSelectionPanel from "@/components/WasteSelectionPanel";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const PickupSchedules = () => {
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);

  const { data: schedules, isLoading } = useQuery({
    queryKey: ["pickup_schedules"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("schedules")
        .select("*, collectors(id, name, area)")
        .order("day_of_week", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["waste_categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("waste_categories").select("*");
      if (error) throw error;
      return data;
    },
  });

  const formatTime = (time: string) => {
    const [h, m] = time.split(":");
    const hour = parseInt(h);
    const ampm = hour >= 12 ? "PM" : "AM";
    return `${hour % 12 || 12}:${m} ${ampm}`;
  };

  if (isLoading) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Loading schedules…
      </div>
    );
  }

  const hasSchedules = schedules && schedules.length > 0;
  const selectedSchedule = schedules?.find((s) => s.id === selectedScheduleId);
  const selectedCollector = selectedSchedule?.collectors as { id: string; name: string; area: string | null } | null;

  return (
    <section className="bg-background px-6 py-16 md:py-24">
      <div className="mx-auto max-w-5xl">
        <h2 className="mb-3 text-center text-3xl font-bold text-foreground md:text-4xl">
          Available Waste Pickup Schedules
        </h2>
        <p className="mx-auto mb-10 max-w-xl text-center text-muted-foreground">
          {selectedScheduleId
            ? "Select waste types and quantities for your chosen schedule."
            : "Browse collector schedules below and choose a time that works for you."}
        </p>

        {!hasSchedules ? (
          <div className="rounded-xl border border-border bg-card p-10 text-center text-muted-foreground">
            <CalendarDays size={40} className="mx-auto mb-3 text-muted-foreground/50" />
            <p className="font-medium">No pickup schedules available yet.</p>
            <p className="mt-1 text-sm">Check back soon — collectors are being onboarded.</p>
            {categories && categories.length > 0 && (
              <div className="mt-6">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Accepted waste categories
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {categories.map((cat) => (
                    <span
                      key={cat.id}
                      className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
                    >
                      {cat.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {schedules.map((schedule) => {
              const collector = schedule.collectors as { id: string; name: string; area: string | null } | null;
              const isSelected = schedule.id === selectedScheduleId;
              return (
                <div
                  key={schedule.id}
                  onClick={() =>
                    setSelectedScheduleId(isSelected ? null : schedule.id)
                  }
                  className={`group cursor-pointer rounded-xl border-2 p-6 transition-all ${
                    isSelected
                      ? "border-primary bg-primary/5 shadow-md"
                      : "border-border bg-card hover:border-primary/40 hover:shadow-lg"
                  }`}
                >
                  {/* Collector */}
                  <div className="mb-4 flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-full ${isSelected ? "bg-primary/20" : "bg-primary/10"}`}>
                      {isSelected ? (
                        <CheckCircle size={20} className="text-primary" />
                      ) : (
                        <User size={20} className="text-primary" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-card-foreground">
                        {collector?.name ?? "Unknown Collector"}
                      </p>
                      {collector?.area && (
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin size={12} /> {collector.area}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Day */}
                  <div className="mb-2 flex items-center gap-2 text-sm text-card-foreground">
                    <CalendarDays size={16} className="text-primary" />
                    <span className="font-medium">
                      {DAYS[schedule.day_of_week] ?? `Day ${schedule.day_of_week}`}
                    </span>
                  </div>

                  {/* Time */}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock size={16} className="text-primary" />
                    <span>
                      {formatTime(schedule.start_time)} – {formatTime(schedule.end_time)}
                    </span>
                  </div>

                  {/* Capacity */}
                  <div className="mt-3 text-xs text-muted-foreground">
                    Capacity: <span className="font-semibold text-foreground">{schedule.pickup_capacity_kg} kg</span>
                  </div>

                  {/* Area badge */}
                  {schedule.area && (
                    <div className="mt-3">
                      <span className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                        {schedule.area}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Waste Selection Panel */}
        {selectedSchedule && selectedCollector && (
          <WasteSelectionPanel
            collectorId={selectedCollector.id}
            collectorName={selectedCollector.name ?? "Unknown"}
            pickupDay={DAYS[selectedSchedule.day_of_week] ?? "Unknown"}
            pickupTime={`${formatTime(selectedSchedule.start_time)} – ${formatTime(selectedSchedule.end_time)}`}
            pickupCapacityKg={Number(selectedSchedule.pickup_capacity_kg) || 100}
            scheduleName={`${selectedCollector.name} — ${DAYS[selectedSchedule.day_of_week]}`}
            scheduleId={selectedSchedule.id}
            onClose={() => setSelectedScheduleId(null)}
          />
        )}

        {/* Accepted categories summary */}
        {hasSchedules && !selectedScheduleId && categories && categories.length > 0 && (
          <div className="mt-10 text-center">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Accepted waste categories
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {categories.map((cat) => (
                <span
                  key={cat.id}
                  className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
                >
                  {cat.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default PickupSchedules;
