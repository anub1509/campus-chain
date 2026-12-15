export type ItemCategory =
  | "Textbooks"
  | "Electronics"
  | "Engineering Gear"
  | "Notes"
  | "Hostel";

export type ItemCondition = "Mint" | "Good" | "Fair";
export interface StudentProfile {
  id: string;
  full_name: string;
  email: string;
  hostel_or_area: string;
  contact_handle?: string;
  upi_id?: string;
  upi_qr_url?: string;
  skills: string[];
  is_runner: boolean;
}
export interface EscrowOrder {
  id: string;
  listing_id: string;
  listing_name: string;
  buyer_id: string;
  buyer_name: string;
  seller_id: string;
  amount_inr: number;
  payment_method: string;
  tx_reference: string;
  status: "locked" | "released" | "refunded";
  created_at: string;
  updated_at: string;
}
export interface StudentProfile {
  id: string;
  full_name: string;
  email: string;
  hostel_or_area: string;
  contact_handle?: string; // <-- add this line
  skills: string[];
  is_runner: boolean;
  // keep any other existing fields you already have here
}

export interface HandoverMessage {
  id: string;
  thread_type: "delivery" | "barter";
  reference_id: string;
  sender_id: string;
  sender_name: string;
  body: string;
  created_at: string;
}

export interface VerifiedPeerContact {
  peer_id: string;
  full_name: string;
  email: string;
  hostel_or_area: string;
  contact_handle: string;
}

export interface StudentProfile {
  id: string;
  email: string;
  full_name: string;
  roll_number: string;
  branch: string;
  hostel_or_area: string;
  skills: string[];
  is_dtu_verified: boolean;
  is_runner: boolean;
}

export interface MarketplaceItem {
  id: string;
  seller_id: string;
  seller_name: string;
  is_dtu_verified: boolean;
  name: string;
  price: string;
  price_inr: number;
  condition: ItemCondition;
  category: ItemCategory;
  description: string;
  status: "available" | "escrow_locked" | "sold";
  created_at?: string;
  image_url?: string;
}

export interface DeliveryRequest {
  id: string;
  requester_id: string;
  requester_name: string;
  runner_id: string | null;
  runner_name: string | null;
  item_title: string;
  pickup_location: string;
  drop_location: string;
  reward: string;
  status: "open" | "accepted" | "delivered";
  created_at: string;
}

export interface BarterTask {
  id: string;
  poster_id: string;
  poster_name: string;
  accepted_by_id: string | null;
  accepted_by_name: string | null;
  title: string;
  subject_tags: string[];
  details: string;
  offer_type: "Skill Barter" | "Paid Bounty";
  offer_detail: string;
  deadline: string;
  status: "open" | "matched" | "completed";
  created_at: string;
}

export interface UserNotification {
  id: string;
  user_id: string;
  type: "delivery_ping" | "barter_match" | "task_accepted";
  title: string;
  message: string;
  reference_id: string | null;
  is_read: boolean;
  created_at: string;
}
export interface EscrowOrder {
  id: string;
  listing_id: string;
  listing_name: string;
  buyer_id: string;
  buyer_name: string;
  seller_id: string;
  amount_inr: number;
  payment_method: string;
  tx_reference: string;
  status: "locked" | "released" | "refunded";
  created_at: string;
  updated_at: string;
}