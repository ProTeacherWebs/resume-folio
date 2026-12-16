"use client";

import type { AiProviderChoice } from "@/types/ai";
import type { ResumeProject, ResumeSnapshot, ResumeVariant } from "@/types/resume";
import { createId, createNewProject } from "@/lib/resume/defaults";
import { resumeProjectSchema, sanitizeResumeData } from "@/lib/resume/validation";

const DB_NAME = "resume-folio-db";
const DB_VERSION = 1;
const STORE_PROJECTS = "projects";
const STORE_META = "meta";

const LS_PROJECTS_KEY = "resume-folio:projects:v1";
const LS_META_KEY = "resume-folio:meta:v1";

interface MetaRecord {
  key: string;
  value: unknown;
}

function deepClone<T>(value: T): T {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

function sortByUpdatedDesc(projects: ResumeProject[]): ResumeProject[] {
  return [...projects].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

function normalizeProject(raw: unknown): ResumeProject | null {
  const parsed = resumeProjectSchema.safeParse(raw);
  if (!parsed.success) {
    return null;
  }
  const project = parsed.data;
  return {
    ...project,
    variants: project.variants.map((variant) => ({
      ...variant,
      data: sanitizeResumeData(variant.data),
    })),
    snapshots: project.snapshots.map((snap) => ({
      ...snap,
      data: sanitizeResumeData(snap.data),
    })),
  };
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
          db.createObjectStore(STORE_PROJECTS, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: "key" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readLocalProjects(): ResumeProject[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LS_PROJECTS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown[];
    if (!Array.isArray(arr)) return [];
    return arr
      .map(normalizeProject)
      .filter((item): item is ResumeProject => item !== null);
  } catch {
    return [];
  }
}

function writeLocalProjects(projects: ResumeProject[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LS_PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Игнорируем переполнение квоты localStorage
  }
}

function readLocalMeta(): Record<string, unknown> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LS_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function writeLocalMeta(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    const current = readLocalMeta();
    current[key] = value;
    window.localStorage.setItem(LS_META_KEY, JSON.stringify(current));
  } catch {
    // Игнорируем ошибку записи localStorage
  }
}

async function getMeta<T>(key: string): Promise<T | null> {
  const db = await openDatabase();
  if (!db) {
    const meta = readLocalMeta();
    return key in meta ? (meta[key] as T) : null;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_META, "readonly");
      const store = tx.objectStore(STORE_META);
      const req = store.get(key);
      req.onsuccess = () => {
        const record = req.result as MetaRecord | undefined;
        resolve(record ? (record.value as T) : null);
      };
      req.onerror = () => {
        const meta = readLocalMeta();
        resolve(key in meta ? (meta[key] as T) : null);
      };
    } catch {
      const meta = readLocalMeta();
      resolve(key in meta ? (meta[key] as T) : null);
    }
  });
}

async function setMeta(key: string, value: unknown): Promise<void> {
  writeLocalMeta(key, value);
  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_META, "readwrite");
      const store = tx.objectStore(STORE_META);
      store.put({ key, value } satisfies MetaRecord);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function listProjects(): Promise<ResumeProject[]> {
  const db = await openDatabase();
  if (!db) {
    return sortByUpdatedDesc(readLocalProjects());
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, "readonly");
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = Array.isArray(req.result) ? req.result : [];
        const normalized = items
          .map(normalizeProject)
          .filter((item): item is ResumeProject => item !== null);
        if (normalized.length === 0) {
          const fallback = readLocalProjects();
          resolve(sortByUpdatedDesc(fallback));
          return;
        }
        resolve(sortByUpdatedDesc(normalized));
      };
      req.onerror = () => resolve(sortByUpdatedDesc(readLocalProjects()));
    } catch {
      resolve(sortByUpdatedDesc(readLocalProjects()));
    }
  });
}

export async function getProject(id: string): Promise<ResumeProject | null> {
  const db = await openDatabase();
  if (!db) {
    return readLocalProjects().find((p) => p.id === id) ?? null;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, "readonly");
      const store = tx.objectStore(STORE_PROJECTS);
      const req = store.get(id);
      req.onsuccess = () => {
        const item = normalizeProject(req.result);
        if (item) {
          resolve(item);
          return;
        }
        resolve(readLocalProjects().find((p) => p.id === id) ?? null);
      };
      req.onerror = () =>
        resolve(readLocalProjects().find((p) => p.id === id) ?? null);
    } catch {
      resolve(readLocalProjects().find((p) => p.id === id) ?? null);
    }
  });
}

export async function saveProject(project: ResumeProject): Promise<ResumeProject> {
  const now = new Date().toISOString();
  const cloned = deepClone(project);
  cloned.updatedAt = now;

  const existingLocal = readLocalProjects();
  const idx = existingLocal.findIndex((p) => p.id === cloned.id);
  if (idx >= 0) {
    existingLocal[idx] = cloned;
  } else {
    existingLocal.unshift(cloned);
  }
  writeLocalProjects(existingLocal);

  const db = await openDatabase();
  if (!db) return cloned;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, "readwrite");
      const store = tx.objectStore(STORE_PROJECTS);
      store.put(cloned);
      tx.oncomplete = () => resolve(cloned);
      tx.onerror = () => resolve(cloned);
    } catch {
      resolve(cloned);
    }
  });
}

export async function deleteProject(id: string): Promise<void> {
  const filtered = readLocalProjects().filter((p) => p.id !== id);
  writeLocalProjects(filtered);

  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_PROJECTS, "readwrite");
      const store = tx.objectStore(STORE_PROJECTS);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function renameProject(
  id: string,
  title: string
): Promise<ResumeProject | null> {
  const project = await getProject(id);
  if (!project) return null;
  const trimmed = title.trim();
  if (!trimmed) return project;
  return saveProject({
    ...project,
    title: trimmed,
  });
}

export async function duplicateProject(id: string): Promise<ResumeProject | null> {
  const source = await getProject(id);
  if (!source) return null;

  const now = new Date().toISOString();
  const variantIdMap = new Map<string, string>();
  const newVariants: ResumeVariant[] = source.variants.map((variant) => {
    const newId = createId("var");
    variantIdMap.set(variant.id, newId);
    return {
      ...deepClone(variant),
      id: newId,
      updatedAt: now,
    };
  });

  const newSnapshots: ResumeSnapshot[] = source.snapshots.map((snap) => ({
    ...deepClone(snap),
    id: createId("snap"),
    variantId: variantIdMap.get(snap.variantId) ?? newVariants[0].id,
  }));

  const duplicated: ResumeProject = {
    ...deepClone(source),
    id: createId("proj"),
    title: `${source.title} (копия)`,
    activeVariantId:
      variantIdMap.get(source.activeVariantId) ?? newVariants[0].id,
    variants: newVariants,
    snapshots: newSnapshots,
    publishedSlug: undefined,
    publishedEditToken: undefined,
    createdAt: now,
    updatedAt: now,
  };

  return saveProject(duplicated);
}

export async function createVacancyVariant(
  projectId: string,
  name: string,
  sourceVariantId?: string
): Promise<ResumeProject | null> {
  const project = await getProject(projectId);
  if (!project) return null;

  const baseVariant =
    project.variants.find((v) => v.id === (sourceVariantId ?? project.activeVariantId)) ??
    project.variants[0];
  if (!baseVariant) return null;

  const now = new Date().toISOString();
  const trimmedName = name.trim() || "Версия под вакансию";
  const newVariant: ResumeVariant = {
    id: createId("var"),
    name: trimmedName,
    isMaster: false,
    data: deepClone(baseVariant.data),
    design: deepClone(baseVariant.design),
    updatedAt: now,
  };

  return saveProject({
    ...project,
    activeVariantId: newVariant.id,
    variants: [...project.variants, newVariant],
  });
}

export async function deleteVacancyVariant(
  projectId: string,
  variantId: string
): Promise<ResumeProject | null> {
  const project = await getProject(projectId);
  if (!project) return null;

  const target = project.variants.find((v) => v.id === variantId);
  if (!target || target.isMaster || project.variants.length <= 1) {
    return project;
  }

  const remaining = project.variants.filter((v) => v.id !== variantId);
  const master = remaining.find((v) => v.isMaster) ?? remaining[0];
  const nextActive =
    project.activeVariantId === variantId ? master.id : project.activeVariantId;

  return saveProject({
    ...project,
    activeVariantId: nextActive,
    variants: remaining,
    snapshots: project.snapshots.filter((s) => s.variantId !== variantId),
  });
}

export async function setActiveVariant(
  projectId: string,
  variantId: string
): Promise<ResumeProject | null> {
  const project = await getProject(projectId);
  if (!project) return null;
  if (!project.variants.some((v) => v.id === variantId)) {
    return project;
  }
  return saveProject({
    ...project,
    activeVariantId: variantId,
  });
}

export async function createSnapshot(
  projectId: string,
  label: string
): Promise<ResumeProject | null> {
  const project = await getProject(projectId);
  if (!project) return null;

  const activeVariant =
    project.variants.find((v) => v.id === project.activeVariantId) ??
    project.variants[0];
  if (!activeVariant) return null;

  const snapshot: ResumeSnapshot = {
    id: createId("snap"),
    variantId: activeVariant.id,
    label: label.trim() || "Контрольная точка",
    data: deepClone(activeVariant.data),
    design: deepClone(activeVariant.design),
    createdAt: new Date().toISOString(),
  };

  const nextSnapshots = [snapshot, ...project.snapshots].slice(0, 30);

  return saveProject({
    ...project,
    snapshots: nextSnapshots,
  });
}

export async function restoreSnapshot(
  projectId: string,
  snapshotId: string
): Promise<ResumeProject | null> {
  const project = await getProject(projectId);
  if (!project) return null;

  const targetSnapshot = project.snapshots.find((s) => s.id === snapshotId);
  if (!targetSnapshot) return project;

  const targetVariant =
    project.variants.find((v) => v.id === targetSnapshot.variantId) ??
    project.variants.find((v) => v.id === project.activeVariantId) ??
    project.variants[0];
  if (!targetVariant) return project;

  const now = new Date().toISOString();
  const safetySnapshot: ResumeSnapshot = {
    id: createId("snap"),
    variantId: targetVariant.id,
    label: "Автосохранение перед откатом",
    data: deepClone(targetVariant.data),
    design: deepClone(targetVariant.design),
    createdAt: now,
  };

  const updatedVariants = project.variants.map((variant) =>
    variant.id === targetVariant.id
      ? {
          ...variant,
          data: deepClone(targetSnapshot.data),
          design: deepClone(targetSnapshot.design),
          updatedAt: now,
        }
      : variant
  );

  return saveProject({
    ...project,
    activeVariantId: targetVariant.id,
    variants: updatedVariants,
    snapshots: [safetySnapshot, ...project.snapshots].slice(0, 30),
  });
}

export async function getPreferredProvider(): Promise<AiProviderChoice> {
  const saved = await getMeta<string>("preferredProvider");
  if (saved === "gemini" || saved === "groq" || saved === "auto") {
    return saved;
  }
  return "auto";
}

export async function setPreferredProvider(
  choice: AiProviderChoice
): Promise<void> {
  await setMeta("preferredProvider", choice);
}

export async function ensureInitialProjects(): Promise<ResumeProject[]> {
  const existing = await listProjects();
  if (existing.length > 0) {
    return existing;
  }

  const demoSeeded = await getMeta<boolean>("demoSeeded");
  if (demoSeeded) {
    return [];
  }

  const demo = createNewProject({
    title: "Резюме — Алексей Соколов",
    withDemo: true,
  });
  await saveProject(demo);
  await setMeta("demoSeeded", true);
  return [demo];
}
