import type { AiDiffChange } from "@/types/ai";
import type { ResumeData } from "@/types/resume";
import { createId } from "@/lib/resume/defaults";

export interface EditableFieldEntry {
  path: string;
  sectionLabel: string;
  value: string;
}

export function serializeEditableFields(data: ResumeData): EditableFieldEntry[] {
  const fields: EditableFieldEntry[] = [];

  if (data.personal.targetRole.trim()) {
    fields.push({
      path: "personal.targetRole",
      sectionLabel: "Желаемая должность",
      value: data.personal.targetRole,
    });
  }

  if (data.summary.trim()) {
    fields.push({
      path: "summary",
      sectionLabel: "Профессиональное описание",
      value: data.summary,
    });
  }

  data.experience.forEach((exp, expIdx) => {
    const prefix = exp.company.trim() || `Опыт #${expIdx + 1}`;
    if (exp.role.trim()) {
      fields.push({
        path: `experience[${expIdx}].role`,
        sectionLabel: `${prefix} — Должность`,
        value: exp.role,
      });
    }
    if (exp.description?.trim()) {
      fields.push({
        path: `experience[${expIdx}].description`,
        sectionLabel: `${prefix} — Описание`,
        value: exp.description,
      });
    }
    exp.highlights.forEach((hl, hlIdx) => {
      if (hl.trim()) {
        fields.push({
          path: `experience[${expIdx}].highlights[${hlIdx}]`,
          sectionLabel: `${prefix} — Достижение ${hlIdx + 1}`,
          value: hl,
        });
      }
    });
  });

  data.projects.forEach((proj, projIdx) => {
    const prefix = proj.title.trim() || `Проект #${projIdx + 1}`;
    if (proj.title.trim()) {
      fields.push({
        path: `projects[${projIdx}].title`,
        sectionLabel: `${prefix} — Название`,
        value: proj.title,
      });
    }
    if (proj.description.trim()) {
      fields.push({
        path: `projects[${projIdx}].description`,
        sectionLabel: `${prefix} — Описание`,
        value: proj.description,
      });
    }
    if (proj.outcome?.trim()) {
      fields.push({
        path: `projects[${projIdx}].outcome`,
        sectionLabel: `${prefix} — Результат`,
        value: proj.outcome,
      });
    }
  });

  data.education.forEach((edu, eduIdx) => {
    const prefix = edu.institution.trim() || `Образование #${eduIdx + 1}`;
    if (edu.degree.trim()) {
      fields.push({
        path: `education[${eduIdx}].degree`,
        sectionLabel: `${prefix} — Степень`,
        value: edu.degree,
      });
    }
    if (edu.details?.trim()) {
      fields.push({
        path: `education[${eduIdx}].details`,
        sectionLabel: `${prefix} — Детали`,
        value: edu.details,
      });
    }
  });

  data.skillGroups.forEach((group, groupIdx) => {
    if (group.category.trim()) {
      fields.push({
        path: `skillGroups[${groupIdx}].category`,
        sectionLabel: `Навыки — Категория ${groupIdx + 1}`,
        value: group.category,
      });
    }
  });

  data.recommendations.forEach((rec, recIdx) => {
    if (rec.text.trim()) {
      fields.push({
        path: `recommendations[${recIdx}].text`,
        sectionLabel: `Рекомендация (${rec.author || recIdx + 1})`,
        value: rec.text,
      });
    }
  });

  return fields;
}

export function getResumeFieldByPath(
  data: ResumeData,
  path: string
): string | null {
  if (path === "personal.targetRole") return data.personal.targetRole;
  if (path === "summary") return data.summary;

  const expMatch = path.match(
    /^experience\[(\d+)\]\.(role|description|highlights\[(\d+)\])$/
  );
  if (expMatch) {
    const exp = data.experience[Number(expMatch[1])];
    if (!exp) return null;
    if (expMatch[2] === "role") return exp.role;
    if (expMatch[2] === "description") return exp.description ?? "";
    const hlIdx = Number(expMatch[3]);
    return typeof exp.highlights[hlIdx] === "string"
      ? exp.highlights[hlIdx]
      : null;
  }

  const projMatch = path.match(
    /^projects\[(\d+)\]\.(title|description|outcome)$/
  );
  if (projMatch) {
    const proj = data.projects[Number(projMatch[1])];
    if (!proj) return null;
    if (projMatch[2] === "title") return proj.title;
    if (projMatch[2] === "description") return proj.description;
    return proj.outcome ?? "";
  }

  const eduMatch = path.match(/^education\[(\d+)\]\.(degree|details)$/);
  if (eduMatch) {
    const edu = data.education[Number(eduMatch[1])];
    if (!edu) return null;
    return eduMatch[2] === "degree" ? edu.degree : (edu.details ?? "");
  }

  const skillCatMatch = path.match(/^skillGroups\[(\d+)\]\.category$/);
  if (skillCatMatch) {
    const group = data.skillGroups[Number(skillCatMatch[1])];
    return group ? group.category : null;
  }

  const recMatch = path.match(/^recommendations\[(\d+)\]\.text$/);
  if (recMatch) {
    const rec = data.recommendations[Number(recMatch[1])];
    return rec ? rec.text : null;
  }

  return null;
}

export function reconcileDiffsWithResume(
  data: ResumeData,
  rawChanges: Array<{
    path: string;
    sectionLabel?: string;
    after: string;
    reason: string;
  }>
): AiDiffChange[] {
  const fieldLookup = new Map(
    serializeEditableFields(data).map((f) => [f.path, f])
  );
  const result: AiDiffChange[] = [];
  const seenPaths = new Set<string>();

  for (const item of rawChanges) {
    if (seenPaths.has(item.path)) continue;
    const currentValue = getResumeFieldByPath(data, item.path);
    if (currentValue === null) continue;
    const trimmedAfter = item.after.trim();
    if (!trimmedAfter || trimmedAfter === currentValue.trim()) continue;

    seenPaths.add(item.path);
    result.push({
      id: createId("diff"),
      path: item.path,
      sectionLabel:
        item.sectionLabel?.trim() ||
        fieldLookup.get(item.path)?.sectionLabel ||
        item.path,
      before: currentValue,
      after: trimmedAfter,
      reason: item.reason.trim() || "Улучшение формулировки",
    });
  }

  return result;
}

export function applyAiDiffChanges(
  data: ResumeData,
  changes: AiDiffChange[]
): ResumeData {
  const next: ResumeData =
    typeof structuredClone === "function"
      ? structuredClone(data)
      : (JSON.parse(JSON.stringify(data)) as ResumeData);

  for (const change of changes) {
    const { path, after } = change;
    if (path === "personal.targetRole") {
      next.personal.targetRole = after;
      continue;
    }
    if (path === "summary") {
      next.summary = after;
      continue;
    }

    const expMatch = path.match(
      /^experience\[(\d+)\]\.(role|description|highlights\[(\d+)\])$/
    );
    if (expMatch) {
      const exp = next.experience[Number(expMatch[1])];
      if (!exp) continue;
      if (expMatch[2] === "role") exp.role = after;
      else if (expMatch[2] === "description") exp.description = after;
      else {
        const hlIdx = Number(expMatch[3]);
        if (hlIdx >= 0 && hlIdx < exp.highlights.length) {
          exp.highlights[hlIdx] = after;
        }
      }
      continue;
    }

    const projMatch = path.match(
      /^projects\[(\d+)\]\.(title|description|outcome)$/
    );
    if (projMatch) {
      const proj = next.projects[Number(projMatch[1])];
      if (!proj) continue;
      if (projMatch[2] === "title") proj.title = after;
      else if (projMatch[2] === "description") proj.description = after;
      else proj.outcome = after;
      continue;
    }

    const eduMatch = path.match(/^education\[(\d+)\]\.(degree|details)$/);
    if (eduMatch) {
      const edu = next.education[Number(eduMatch[1])];
      if (!edu) continue;
      if (eduMatch[2] === "degree") edu.degree = after;
      else edu.details = after;
      continue;
    }

    const skillCatMatch = path.match(/^skillGroups\[(\d+)\]\.category$/);
    if (skillCatMatch) {
      const group = next.skillGroups[Number(skillCatMatch[1])];
      if (group) group.category = after;
      continue;
    }

    const recMatch = path.match(/^recommendations\[(\d+)\]\.text$/);
    if (recMatch) {
      const rec = next.recommendations[Number(recMatch[1])];
      if (rec) rec.text = after;
    }
  }

  return next;
}
