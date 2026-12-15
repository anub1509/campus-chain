export type ItemCategory =
  | "Textbooks"
  | "Electronics"
  | "Engineering Gear"
  | "Notes"
  | "Hostel";

export type ItemCondition = "Mint" | "Good" | "Fair";

export interface MarketplaceItem {
  id: number;
  name: string;
  price: string;
  priceInr: number;
  condition: ItemCondition;
  category: ItemCategory;
  description: string;
}

export const INITIAL_ITEMS: MarketplaceItem[] = [
  {
    id: 1,
    name: "Used Aerodynamics Textbook",
    price: "15 ALGO",
    priceInr: 450,
    condition: "Good",
    category: "Textbooks",
    description: "Clean pages with minimal pencil highlights, ideal for 2nd/3rd year Mech & AE.",
  },
  {
    id: 2,
    name: "Defianz Custom CAD Mouse",
    price: "25 ALGO",
    priceInr: 750,
    condition: "Mint",
    category: "Electronics",
    description: "High-DPI ergonomic mouse tuned for SolidWorks and AutoCAD assemblies.",
  },
  {
    id: 3,
    name: "Engineering Graphics Drafter",
    price: "10 ALGO",
    priceInr: 300,
    condition: "Fair",
    category: "Engineering Gear",
    description: "Complete mini-drafter with clamp and carry cover, used for two semesters.",
  },
  {
    id: 4,
    name: "Node.js Crash Course Notes",
    price: "5 ALGO",
    priceInr: 150,
    condition: "Mint",
    category: "Notes",
    description: "Spiral-bound backend notes covering Express, REST APIs, and JWT auth.",
  },
]