import express from "express";
import { createServer as createViteServer } from "vite";
import mongoose from "mongoose";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI;
let isConnected = false;

if (MONGODB_URI) {
  mongoose.connect(MONGODB_URI)
    .then(() => {
      console.log("Connected to MongoDB");
      isConnected = true;
    })
    .catch((err) => {
      console.error("MongoDB connection error:", err);
      console.log("Falling back to in-memory storage.");
    });
} else {
  console.log("No MONGODB_URI provided. Using in-memory storage.");
}

// Schema
const workEntrySchema = new mongoose.Schema({
  date: { type: Date, default: Date.now },
  project: { type: String, required: true },
  workToDo: { type: String, required: true },
  givenTime: String,
  completeTime: String,
  incomplete: String,
  complete: { type: String, enum: ["Done", "Not Complete", "In Progress"], default: "Not Complete" },
  websiteLink: String,
}, { timestamps: true });

const WorkEntry = mongoose.model("WorkEntry", workEntrySchema);

// In-memory fallback storage
let inMemoryEntries: any[] = [];

// API Routes
app.get("/api/work-entries", async (req, res) => {
  try {
    if (isConnected) {
      const entries = await WorkEntry.find().sort({ date: -1 });
      return res.json(entries);
    }
    res.json([...inMemoryEntries].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch entries" });
  }
});

app.post("/api/work-entries", async (req, res) => {
  try {
    if (isConnected) {
      const newEntry = new WorkEntry(req.body);
      await newEntry.save();
      return res.status(201).json(newEntry);
    }
    const newEntry = { 
      _id: Math.random().toString(36).substr(2, 9),
      ...req.body,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    inMemoryEntries.push(newEntry);
    res.status(201).json(newEntry);
  } catch (error) {
    res.status(400).json({ error: "Failed to create entry" });
  }
});

app.put("/api/work-entries/:id", async (req, res) => {
  try {
    if (isConnected) {
      const updatedEntry = await WorkEntry.findByIdAndUpdate(req.params.id, req.body, { new: true });
      if (!updatedEntry) return res.status(404).json({ error: "Entry not found" });
      return res.json(updatedEntry);
    }
    const index = inMemoryEntries.findIndex(e => e._id === req.params.id);
    if (index === -1) return res.status(404).json({ error: "Entry not found" });
    inMemoryEntries[index] = { ...inMemoryEntries[index], ...req.body, updatedAt: new Date().toISOString() };
    res.json(inMemoryEntries[index]);
  } catch (error) {
    res.status(400).json({ error: "Failed to update entry" });
  }
});

app.delete("/api/work-entries/:id", async (req, res) => {
  try {
    if (isConnected) {
      const deletedEntry = await WorkEntry.findByIdAndDelete(req.params.id);
      if (!deletedEntry) return res.status(404).json({ error: "Entry not found" });
      return res.json({ message: "Entry deleted successfully" });
    }
    const index = inMemoryEntries.findIndex(e => e._id === req.params.id);
    if (index === -1) return res.status(404).json({ error: "Entry not found" });
    inMemoryEntries.splice(index, 1);
    res.json({ message: "Entry deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete entry" });
  }
});

// Vite middleware setup
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

setupVite();
