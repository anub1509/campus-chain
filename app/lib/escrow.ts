import { supabase } from "./supabase";

export async function lockListingEscrow(
  listingId: string,
  paymentMethod = "upi_escrow",
  txReference = ""
): Promise<string> {
  const { data, error } = await supabase.rpc("lock_listing_escrow", {
    p_listing_id: listingId,
    p_payment_method: paymentMethod,
    p_tx_reference: txReference,
  });

  if (error) throw new Error(error.message);
  return String(data);
}

export async function releaseListingEscrow(orderId: string): Promise<void> {
  const { error } = await supabase.rpc("release_listing_escrow", {
    p_order_id: orderId,
  });
  if (error) throw new Error(error.message);
}

export async function cancelListingEscrow(orderId: string): Promise<void> {
  const { error } = await supabase.rpc("cancel_listing_escrow", {
    p_order_id: orderId,
  });
  if (error) throw new Error(error.message);
}