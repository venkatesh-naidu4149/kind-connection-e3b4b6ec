import { useState } from "react";
import HeroSection from "@/components/HeroSection";
import WasteCategories from "@/components/WasteCategories";
import CollectionServices from "@/components/CollectionServices";
import PickupSchedules from "@/components/PickupSchedules";
import { Recycle } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const Index = () => {
  const { user } = useAuth();
  const [showSchedules, setShowSchedules] = useState(false);
  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-2 font-bold text-primary">
            <Recycle size={24} />
            <span className="text-lg">EcoDispose</span>
          </div>
          <div className="hidden gap-4 text-sm font-medium md:flex">
            <a href="#categories" className="text-muted-foreground transition-colors hover:text-foreground">Categories</a>
            <a href="#services" className="text-muted-foreground transition-colors hover:text-foreground">Services</a>
            {user ? (
              <Link to="/dashboard" className="text-primary font-semibold hover:underline">Dashboard</Link>
            ) : (
              <Link to="/auth" className="text-primary font-semibold hover:underline">Sign In</Link>
            )}
          </div>
        </div>
      </nav>

      <HeroSection />
      <div id="categories">
        <WasteCategories />
      </div>
      <div id="services">
        <CollectionServices onRequestPickup={() => setShowSchedules(!showSchedules)} />
      </div>
      {showSchedules && (
        <div id="schedules">
          <PickupSchedules />
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-border bg-card px-6 py-8">
        <div className="mx-auto max-w-5xl text-center text-sm text-muted-foreground">
          © 2026 EcoDispose — Smart Disposal Management System
        </div>
      </footer>
    </div>
  );
};

export default Index;
