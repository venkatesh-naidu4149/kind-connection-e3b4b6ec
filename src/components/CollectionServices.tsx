import { Truck, CalendarClock, MapPin, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";

const services = [
  {
    icon: Truck,
    title: "Scheduled Pickup",
    description:
      "Book regular or one-time waste pickups at your doorstep. Our fleet covers residential and commercial areas.",
  },
  {
    icon: CalendarClock,
    title: "Flexible Timing",
    description:
      "Choose from daily, weekly, or monthly collection schedules that fit your needs and waste output.",
  },
  {
    icon: MapPin,
    title: "Drop-off Points",
    description:
      "Locate the nearest community drop-off centers for specialized waste like e-waste and hazardous materials.",
  },
  {
    icon: PhoneCall,
    title: "On-Demand Collection",
    description:
      "Need an urgent pickup? Request on-demand collection and our team will be at your location within hours.",
  },
];

interface CollectionServicesProps {
  onRequestPickup?: () => void;
}

const CollectionServices = ({ onRequestPickup }: CollectionServicesProps) => {
  return (
    <section className="bg-secondary px-6 py-16 md:py-24">
      <div className="mx-auto max-w-5xl">
        <div className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold text-secondary-foreground md:text-4xl">
            Collection Services
          </h2>
          <p className="mx-auto max-w-xl text-muted-foreground">
            Reliable and convenient waste collection options designed to keep
            your environment clean.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {services.map((service) => {
            const Icon = service.icon;
            return (
              <div
                key={service.title}
                className="flex gap-4 rounded-xl border border-border bg-card p-6 transition-shadow hover:shadow-lg"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <Icon size={24} className="text-primary" />
                </div>
                <div>
                  <h3 className="mb-1 text-lg font-semibold text-card-foreground">
                    {service.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {service.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        {onRequestPickup && (
          <div className="mt-10 text-center">
            <Button size="lg" onClick={onRequestPickup}>
              <Truck size={18} /> Request Waste Pickup
            </Button>
          </div>
        )}
      </div>
    </section>
  );
};

export default CollectionServices;
