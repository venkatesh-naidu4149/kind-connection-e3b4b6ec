import { Recycle, Leaf, Cpu, Wine, CircleDot } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface Category {
  name: string;
  icon: LucideIcon;
  description: string;
  color: string;
  bgColor: string;
}

const categories: Category[] = [
  {
    name: "Plastic",
    icon: Recycle,
    description:
      "Bottles, containers, packaging films, and other recyclable plastic items.",
    color: "text-eco-sky",
    bgColor: "bg-eco-sky/10",
  },
  {
    name: "Organic",
    icon: Leaf,
    description:
      "Food scraps, yard waste, and biodegradable materials for composting.",
    color: "text-eco-leaf",
    bgColor: "bg-eco-leaf/10",
  },
  {
    name: "Metal",
    icon: CircleDot,
    description:
      "Aluminum cans, steel containers, copper wiring, and scrap metals.",
    color: "text-muted-foreground",
    bgColor: "bg-muted",
  },
  {
    name: "E-Waste",
    icon: Cpu,
    description:
      "Old electronics, batteries, circuit boards, and obsolete devices.",
    color: "text-accent",
    bgColor: "bg-accent/10",
  },
  {
    name: "Glass",
    icon: Wine,
    description:
      "Bottles, jars, windowpanes, and other glass items for recycling.",
    color: "text-eco-earth",
    bgColor: "bg-eco-earth/10",
  },
];

const WasteCategories = () => {
  return (
    <section className="bg-background px-6 py-16 md:py-24">
      <div className="mx-auto max-w-5xl">
        <div className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold text-foreground md:text-4xl">
            Waste Categories
          </h2>
          <p className="mx-auto max-w-xl text-muted-foreground">
            We handle all major waste types with dedicated processing and
            recycling pipelines for each category.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.name}
                className="group rounded-xl border border-border bg-card p-6 transition-shadow hover:shadow-lg"
              >
                <div
                  className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg ${cat.bgColor}`}
                >
                  <Icon size={24} className={cat.color} />
                </div>
                <h3 className="mb-2 text-lg font-semibold text-card-foreground">
                  {cat.name}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {cat.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default WasteCategories;
