import {
  Award,
  Car,
  Check,
  Coffee,
  Droplets,
  Heart,
  PawPrint,
  Pizza,
  Scissors,
  ShoppingBag,
  Sparkles,
  Star,
  Wrench,
} from "lucide-react";

export const STAMP_ICON_OPTIONS = [
  { key: "wrench", label: "Oficina / Óleo" },
  { key: "coffee", label: "Café" },
  { key: "scissors", label: "Barbearia / Salão" },
  { key: "pizza", label: "Restaurante / Pizza" },
  { key: "droplets", label: "Lava-jato" },
  { key: "paw", label: "Pet shop" },
  { key: "bag", label: "Loja" },
  { key: "car", label: "Automotivo" },
  { key: "star", label: "Estrela" },
  { key: "heart", label: "Favorito" },
  { key: "sparkles", label: "Premium" },
  { key: "award", label: "Prêmio" },
  { key: "check", label: "Check" },
] as const;

export type StampIconKey = (typeof STAMP_ICON_OPTIONS)[number]["key"];

export function StampIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case "wrench":
      return <Wrench className={className} />;
    case "coffee":
      return <Coffee className={className} />;
    case "scissors":
      return <Scissors className={className} />;
    case "pizza":
      return <Pizza className={className} />;
    case "droplets":
      return <Droplets className={className} />;
    case "paw":
      return <PawPrint className={className} />;
    case "bag":
      return <ShoppingBag className={className} />;
    case "car":
      return <Car className={className} />;
    case "star":
      return <Star className={className} />;
    case "heart":
      return <Heart className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "award":
      return <Award className={className} />;
    default:
      return <Check className={className} />;
  }
}
