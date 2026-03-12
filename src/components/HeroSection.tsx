import { Recycle, Leaf, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const HeroSection = () => {
  return (
    <section className="relative overflow-hidden bg-primary px-6 py-20 md:py-28">
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0 opacity-10">
        <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-primary-foreground" />
        <div className="absolute -bottom-10 -right-10 h-56 w-56 rounded-full bg-primary-foreground" />
      </div>

      <div className="relative mx-auto max-w-5xl text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-4 py-1.5 text-sm text-primary-foreground">
          <Leaf size={16} />
          Smart Waste Solutions
        </div>

        <h1 className="mb-5 text-4xl font-bold tracking-tight text-primary-foreground md:text-5xl lg:text-6xl">
          Smart Disposal
          <br />
          Management System
        </h1>

        <p className="mx-auto mb-8 max-w-2xl text-lg text-primary-foreground/80">
          Streamline your waste management with intelligent categorization,
          scheduled pickups, and eco-friendly disposal tracking — all in one
          dashboard.
        </p>

        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          <Link to="/auth" className="inline-flex items-center gap-2 rounded-lg bg-primary-foreground px-6 py-3 font-semibold text-primary transition-transform hover:scale-105">
            Get Started <ArrowRight size={18} />
          </Link>
          <a href="#categories" className="inline-flex items-center gap-2 rounded-lg border border-primary-foreground/30 px-6 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10">
            <Recycle size={18} /> Learn More
          </a>
        </div>

        {/* Stats */}
        <div className="mt-14 grid grid-cols-2 gap-6 md:grid-cols-4">
          {[
            { value: "5", label: "Waste Categories" },
            { value: "24/7", label: "Pickup Scheduling" },
            { value: "98%", label: "Recycling Rate" },
            { value: "10K+", label: "Users Served" },
          ].map((stat) => (
            <div key={stat.label} className="text-primary-foreground">
              <div className="text-2xl font-bold md:text-3xl">{stat.value}</div>
              <div className="text-sm text-primary-foreground/60">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
