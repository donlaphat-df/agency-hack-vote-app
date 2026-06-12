import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import xlsx from "xlsx";
import {
  FACTORS,
  PASS_THRESHOLD,
  MAX_SCORE,
  getProjects,
  addProject,
  updateProject,
  deleteProject,
  addVote,
  getResults,
  getAllVotes,
} from "./src/store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || "letmein";

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function requireAdmin(req, res, next) {
  const key = req.get("x-admin-key") || req.query.key;
  if (key !== ADMIN_KEY) return res.status(401).json({ error: "Unauthorized" });
  next();
}

const wrap = (fn) => (req, res) =>
  Promise.resolve(fn(req, res)).catch((e) => {
    console.error(e);
    res.status(400).json({ error: e.message });
  });

app.get("/api/config", (req, res) => {
  res.json({ factors: FACTORS, passThreshold: PASS_THRESHOLD, maxScore: MAX_SCORE });
});

app.get("/api/projects", wrap(async (req, res) => {
  res.json(await getProjects());
}));

app.post("/api/projects", requireAdmin, wrap(async (req, res) => {
  if (!req.body?.name?.trim()) throw new Error("Project name is required");
  res.status(201).json(await addProject(req.body));
}));

app.put("/api/projects/:id", requireAdmin, wrap(async (req, res) => {
  const updated = await updateProject(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json(updated);
}));

app.delete("/api/projects/:id", requireAdmin, wrap(async (req, res) => {
  await deleteProject(req.params.id);
  res.status(204).end();
}));

app.post("/api/votes", wrap(async (req, res) => {
  const vote = await addVote(req.body);
  res.status(201).json(vote);
}));

app.get("/api/results", wrap(async (req, res) => {
  res.json(await getResults());
}));

app.get("/api/votes", requireAdmin, wrap(async (req, res) => {
  res.json(await getAllVotes());
}));

app.get("/api/export", requireAdmin, wrap(async (req, res) => {
  const [results, votes] = await Promise.all([getResults(), getAllVotes()]);

  const summary = results.map((r, i) => {
    const row = {
      Rank: i + 1,
      Project: r.name,
      Votes: r.voteCount,
      "Avg Total": r.avgTotal,
      Status: r.avgTotal >= PASS_THRESHOLD ? "PASS" : "REVISE",
    };
    for (const f of FACTORS) row[`Avg ${f.label}`] = Number(r.factorAvg[f.key].toFixed(2));
    return row;
  });

  const raw = votes.map((v) => {
    const row = { Timestamp: v.createdAt, Project: v.projectName, Voter: v.voter };
    for (const f of FACTORS) row[f.label] = v.scores[f.key];
    row.Total = v.total;
    row.Status = v.passed ? "PASS" : "REVISE";
    return row;
  });

  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(
    wb,
    xlsx.utils.json_to_sheet(summary.length ? summary : [{ Note: "No data yet" }]),
    "Summary"
  );
  xlsx.utils.book_append_sheet(
    wb,
    xlsx.utils.json_to_sheet(raw.length ? raw : [{ Note: "No votes yet" }]),
    "Votes"
  );

  const buf = xlsx.write(wb, { type: "buffer", bookType: "xlsx" });
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader("Content-Disposition", `attachment; filename="blitz-score-${stamp}.xlsx"`);
  res.send(buf);
}));

app.listen(PORT, () => {
  console.log(`Blitz Voter running on http://localhost:${PORT}`);
});
