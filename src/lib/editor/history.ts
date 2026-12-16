import type { ResumeData, ResumeDesign } from "@/types/resume";

export interface EditorStateSnapshot {
  data: ResumeData;
  design: ResumeDesign;
}

export interface HistoryStack {
  past: EditorStateSnapshot[];
  present: EditorStateSnapshot;
  future: EditorStateSnapshot[];
}

const MAX_HISTORY_STEPS = 50;

function cloneState(state: EditorStateSnapshot): EditorStateSnapshot {
  if (typeof structuredClone === "function") {
    return structuredClone(state);
  }
  return JSON.parse(JSON.stringify(state)) as EditorStateSnapshot;
}

function areEqual(a: EditorStateSnapshot, b: EditorStateSnapshot): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function createHistory(initial: EditorStateSnapshot): HistoryStack {
  return {
    past: [],
    present: cloneState(initial),
    future: [],
  };
}

export function pushHistory(
  stack: HistoryStack,
  next: EditorStateSnapshot
): HistoryStack {
  const clonedNext = cloneState(next);
  if (areEqual(stack.present, clonedNext)) {
    return stack;
  }

  const nextPast = [...stack.past, stack.present].slice(-MAX_HISTORY_STEPS);
  return {
    past: nextPast,
    present: clonedNext,
    future: [],
  };
}

export function undoHistory(stack: HistoryStack): HistoryStack {
  if (stack.past.length === 0) return stack;
  const previous = stack.past[stack.past.length - 1];
  const remainingPast = stack.past.slice(0, -1);
  return {
    past: remainingPast,
    present: cloneState(previous),
    future: [stack.present, ...stack.future].slice(0, MAX_HISTORY_STEPS),
  };
}

export function redoHistory(stack: HistoryStack): HistoryStack {
  if (stack.future.length === 0) return stack;
  const [next, ...remainingFuture] = stack.future;
  return {
    past: [...stack.past, stack.present].slice(-MAX_HISTORY_STEPS),
    present: cloneState(next),
    future: remainingFuture,
  };
}

export function canUndo(stack: HistoryStack): boolean {
  return stack.past.length > 0;
}

export function canRedo(stack: HistoryStack): boolean {
  return stack.future.length > 0;
}
