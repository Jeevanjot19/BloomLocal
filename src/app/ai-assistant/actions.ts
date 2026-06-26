"use server";

import { suggestBouquet } from "@/ai/flows/ai-bouquet-suggestions";
import type { SuggestBouquetInput, SuggestBouquetOutput } from "@/ai/flows/ai-bouquet-suggestions";

export async function suggestBouquetAction(
  input: SuggestBouquetInput
): Promise<SuggestBouquetOutput> {
  // Here you could add extra validation, logging, or error handling
  try {
    const output = await suggestBouquet(input);
    return output;
  } catch (error) {
    console.error("Error in suggestBouquetAction:", error);
    // Re-throw or return a structured error object
    throw new Error("Failed to get bouquet suggestions from AI.");
  }
}
