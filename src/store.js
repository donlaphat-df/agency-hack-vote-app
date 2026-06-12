import { readFile, writeFile, mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

// The five Blitzscaling factors from the workshop. Each is scored 1-5.
// A team total below 12 means "go back and revise the idea".
export const FACTORS = [
  {
    key: "market_size",
    label: "Market Size",
    question: "ตลาดนี้ใหญ่พอให้โต 10 เท่าใน 3 ปีไหม",
  },
  {
    key: "network_effects",
    label: "Network Effects",
    question: "ยิ่งมีผู้ใช้มาก บริการยิ่งมีค่าขึ้นไหม",
  },
  {
    key: "distribution",
    label: "Distribution",
    question: "เราใช้ฐานลูกค้า/ช่องทางเดิมเข้าถึงตลาดได้ไหม",
  },
  {
    key: "gross_margin",
    label: "Gross Margin",
    question: "ขายเพิ่ม 1 หน่วย ต้นทุนเพิ่มน้อยมากไหม",
  },
  {
    key: "speed_to_mvp",
    label: "Speed to MVP",
    question: "ทีมเราสร้างตัวพิสูจน์ไอเดียได้ใน 2 ชม. ไหม",
  },
];

export const PASS_THRESHOLD = 12;
export const MAX_SCORE = FACTORS.length * 5;

const empty = { projects: [], votes: [] };
let cache = null;

async function load() {
  if (cache) return cache;
  try {
    const raw = await readFile(STORE_PATH, "utf8");
    cache = { ...empty, ...JSON.parse(raw) };
  } catch {
    cache = structuredClone(empty);
  }
  return cache;
}

async function persist() {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(STORE_PATH, JSON.stringify(cache, null, 2));
}

export async function getProjects() {
  const db = await load();
  return db.projects;
}

export async function addProject({ name, description = "" }) {
  const db = await load();
  const project = {
    id: randomUUID(),
    name: String(name).trim(),
    description: String(description).trim(),
    createdAt: new Date().toISOString(),
  };
  db.projects.push(project);
  await persist();
  return project;
}

export async function updateProject(id, { name, description }) {
  const db = await load();
  const p = db.projects.find((x) => x.id === id);
  if (!p) return null;
  if (name !== undefined) p.name = String(name).trim();
  if (description !== undefined) p.description = String(description).trim();
  await persist();
  return p;
}

export async function deleteProject(id) {
  const db = await load();
  db.projects = db.projects.filter((x) => x.id !== id);
  db.votes = db.votes.filter((v) => v.projectId !== id);
  await persist();
}

export async function addVote({ projectId, voter, scores }) {
  const db = await load();
  const project = db.projects.find((x) => x.id === projectId);
  if (!project) throw new Error("Unknown project");

  const clean = {};
  let total = 0;
  for (const f of FACTORS) {
    const n = Number(scores?.[f.key]);
    if (!Number.isInteger(n) || n < 1 || n > 5) {
      throw new Error(`Invalid score for ${f.label}`);
    }
    clean[f.key] = n;
    total += n;
  }

  const vote = {
    id: randomUUID(),
    projectId,
    projectName: project.name,
    voter: String(voter || "anonymous").trim().slice(0, 60) || "anonymous",
    scores: clean,
    total,
    passed: total >= PASS_THRESHOLD,
    createdAt: new Date().toISOString(),
  };
  db.votes.push(vote);
  await persist();
  return vote;
}

export async function getResults() {
  const db = await load();
  return db.projects
    .map((p) => {
      const votes = db.votes.filter((v) => v.projectId === p.id);
      const count = votes.length;
      const sum = votes.reduce((a, v) => a + v.total, 0);
      const avg = count ? sum / count : 0;
      const factorAvg = {};
      for (const f of FACTORS) {
        factorAvg[f.key] = count
          ? votes.reduce((a, v) => a + v.scores[f.key], 0) / count
          : 0;
      }
      return {
        id: p.id,
        name: p.name,
        description: p.description,
        voteCount: count,
        sumTotal: sum,
        avgTotal: Number(avg.toFixed(2)),
        factorAvg,
        passed: avg >= PASS_THRESHOLD,
      };
    })
    .sort((a, b) => b.avgTotal - a.avgTotal);
}

export async function getAllVotes() {
  const db = await load();
  return db.votes;
}
