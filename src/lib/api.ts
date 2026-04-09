import { WorkEntry } from "../types";

const API_URL = "https://worktracker-3d5t.onrender.com/api";

export const api = {
  async getWorkEntries(): Promise<WorkEntry[]> {
    const response = await fetch(`${API_URL}/work-entries`);
    if (!response.ok) throw new Error("Failed to fetch entries");
    return response.json();
  },

  async createWorkEntry(entry: Omit<WorkEntry, "_id">): Promise<WorkEntry> {
    const response = await fetch(`${API_URL}/work-entries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    });
    if (!response.ok) throw new Error("Failed to create entry");
    return response.json();
  },

  async updateWorkEntry(id: string, entry: Partial<WorkEntry>): Promise<WorkEntry> {
    const response = await fetch(`${API_URL}/work-entries/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    });
    if (!response.ok) throw new Error("Failed to update entry");
    return response.json();
  },

  async deleteWorkEntry(id: string): Promise<void> {
    const response = await fetch(`${API_URL}/work-entries/${id}`, {
      method: "DELETE",
    });
    if (!response.ok) throw new Error("Failed to delete entry");
  },
};
