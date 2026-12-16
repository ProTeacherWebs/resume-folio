"use client";

import { useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowLeft,
  ArrowRight,
  DotsSixVertical,
  Eye,
  EyeSlash,
  Plus,
  Trash,
} from "@phosphor-icons/react";
import type { ResumeData, SectionKey } from "@/types/resume";
import { createId } from "@/lib/resume/defaults";
import { SECTION_META } from "@/lib/templates/presets";
import { PhotoUploader } from "./PhotoUploader";

interface StepWizardFormProps {
  data: ResumeData;
  onChange: (next: ResumeData) => void;
}

const WIZARD_STEPS = [
  { id: "personal", title: "1. Контакты и фото" },
  { id: "summary", title: "2. О себе" },
  { id: "experience", title: "3. Опыт работы" },
  { id: "education", title: "4. Образование и курсы" },
  { id: "skills", title: "5. Навыки и языки" },
  { id: "projects", title: "6. Проекты" },
  { id: "extras", title: "7. Рекомендации и своё" },
] as const;

const SECTION_TO_STEP: Record<SectionKey, number> = {
  summary: 1,
  experience: 2,
  education: 3,
  courses: 3,
  certificates: 3,
  skills: 4,
  languages: 4,
  projects: 5,
  recommendations: 6,
  custom: 6,
};

function SortableSectionRow({
  sectionKey,
  hidden,
  countLabel,
  onToggleHidden,
  onJumpToEdit,
}: {
  sectionKey: SectionKey;
  hidden: boolean;
  countLabel: string;
  onToggleHidden: (key: SectionKey) => void;
  onJumpToEdit: (key: SectionKey) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sectionKey });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-testid={`dnd-section-${sectionKey}`}
      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 ${
        isDragging
          ? "z-10 border-[var(--rf-accent)] bg-[var(--rf-accent-soft)] shadow-md"
          : hidden
            ? "border-[var(--rf-border)] bg-[var(--rf-desk)]/60 opacity-65"
            : "border-[var(--rf-border)] bg-[var(--rf-surface)]"
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Перетащить раздел ${SECTION_META[sectionKey].label}`}
          className="cursor-grab touch-none rounded p-1 text-[var(--rf-faint)] hover:bg-[var(--rf-subtle)] hover:text-[var(--rf-ink)] active:cursor-grabbing"
        >
          <DotsSixVertical size={16} />
        </button>
        <button
          type="button"
          onClick={() => onJumpToEdit(sectionKey)}
          className="min-w-0 text-left"
        >
          <p className="truncate text-xs font-semibold text-[var(--rf-ink)]">
            {SECTION_META[sectionKey].label}
          </p>
          <p className="text-[11px] text-[var(--rf-muted)]">{countLabel}</p>
        </button>
      </div>

      <button
        type="button"
        onClick={() => onToggleHidden(sectionKey)}
        aria-label={
          hidden
            ? `Показать раздел ${SECTION_META[sectionKey].label}`
            : `Скрыть раздел ${SECTION_META[sectionKey].label}`
        }
        className="inline-flex items-center gap-1 rounded-md border border-[var(--rf-border)] px-2 py-1 text-[11px] font-medium text-[var(--rf-muted)] hover:bg-[var(--rf-subtle)] hover:text-[var(--rf-ink)]"
      >
        {hidden ? <EyeSlash size={13} /> : <Eye size={13} />}
        {hidden ? "Скрыт" : "Виден"}
      </button>
    </div>
  );
}

function SortableItemShell({
  id,
  title,
  onDelete,
  children,
}: {
  id: string;
  title: string;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-3.5 ${
        isDragging ? "ring-2 ring-[var(--rf-accent)]" : ""
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--rf-border)] pb-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Перетащить ${title}`}
            className="cursor-grab touch-none rounded p-1 text-[var(--rf-faint)] hover:bg-[var(--rf-subtle)]"
          >
            <DotsSixVertical size={15} />
          </button>
          <span className="truncate text-xs font-semibold text-[var(--rf-ink)]">
            {title}
          </span>
        </div>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Удалить ${title}`}
          className="rounded p-1 text-[var(--rf-muted)] hover:bg-[var(--rf-danger-soft)] hover:text-[var(--rf-danger)]"
        >
          <Trash size={14} />
        </button>
      </div>
      {children}
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="block space-y-1">
      <span className="block text-[11px] font-medium text-[var(--rf-muted)]">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1.5 text-xs text-[var(--rf-ink)] outline-none focus:border-[var(--rf-accent)]"
      />
    </label>
  );
}

export function StepWizardForm({ data, onChange }: StepWizardFormProps) {
  const [subMode, setSubMode] = useState<"wizard" | "sections">("wizard");
  const [step, setStep] = useState(0);
  const [skillDrafts, setSkillDrafts] = useState<Record<string, string>>({});

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function getSectionCountLabel(key: SectionKey): string {
    switch (key) {
      case "summary":
        return data.summary.trim() ? "Заполнено" : "Пусто";
      case "experience":
        return `${data.experience.length} мест(а) работы`;
      case "education":
        return `${data.education.length} записей`;
      case "courses":
        return `${data.courses.length} курсов`;
      case "certificates":
        return `${data.certificates.length} сертиф.`;
      case "skills":
        return `${data.skillGroups.reduce((acc, g) => acc + g.items.length, 0)} навыков`;
      case "languages":
        return `${data.languages.length} языков`;
      case "projects":
        return `${data.projects.length} проектов`;
      case "recommendations":
        return `${data.recommendations.length} отзывов`;
      case "custom":
        return `${data.customSections.length} разделов`;
    }
  }

  function handleSectionDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = data.sectionOrder.indexOf(active.id as SectionKey);
    const newIndex = data.sectionOrder.indexOf(over.id as SectionKey);
    if (oldIndex < 0 || newIndex < 0) return;
    onChange({
      ...data,
      sectionOrder: arrayMove(data.sectionOrder, oldIndex, newIndex),
    });
  }

  function toggleHiddenSection(key: SectionKey) {
    const exists = data.hiddenSections.includes(key);
    onChange({
      ...data,
      hiddenSections: exists
        ? data.hiddenSections.filter((s) => s !== key)
        : [...data.hiddenSections, key],
    });
  }

  function handleExperienceDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = data.experience.findIndex((i) => i.id === active.id);
    const newIndex = data.experience.findIndex((i) => i.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    onChange({
      ...data,
      experience: arrayMove(data.experience, oldIndex, newIndex),
    });
  }

  function handleProjectDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = data.projects.findIndex((i) => i.id === active.id);
    const newIndex = data.projects.findIndex((i) => i.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    onChange({
      ...data,
      projects: arrayMove(data.projects, oldIndex, newIndex),
    });
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 border-b border-[var(--rf-border)] bg-[var(--rf-desk)]/60 p-1.5">
        <button
          type="button"
          onClick={() => setSubMode("wizard")}
          className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            subMode === "wizard"
              ? "bg-[var(--rf-surface)] text-[var(--rf-ink)] shadow-xs"
              : "text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
          }`}
        >
          Пошаговое заполнение
        </button>
        <button
          type="button"
          onClick={() => setSubMode("sections")}
          className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            subMode === "sections"
              ? "bg-[var(--rf-surface)] text-[var(--rf-ink)] shadow-xs"
              : "text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
          }`}
        >
          Разделы (DnD / скрытие)
        </button>
      </div>

      {subMode === "sections" ? (
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <p className="text-xs leading-relaxed text-[var(--rf-muted)]">
            Перетаскивайте разделы за левую ручку, чтобы менять их порядок на
            листе A4. Скрытые разделы сохраняют данные, но не попадают на лист и
            в экспорт.
          </p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleSectionDragEnd}
          >
            <SortableContext
              items={data.sectionOrder}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2">
                {data.sectionOrder.map((key) => (
                  <SortableSectionRow
                    key={key}
                    sectionKey={key}
                    hidden={data.hiddenSections.includes(key)}
                    countLabel={getSectionCountLabel(key)}
                    onToggleHidden={toggleHiddenSection}
                    onJumpToEdit={(targetKey) => {
                      setStep(SECTION_TO_STEP[targetKey]);
                      setSubMode("wizard");
                    }}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      ) : (
        <>
          <div className="flex gap-1 overflow-x-auto border-b border-[var(--rf-border)] px-3 py-2">
            {WIZARD_STEPS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStep(idx)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  step === idx
                    ? "bg-[var(--rf-ink)] text-white"
                    : "bg-[var(--rf-desk)] text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
                }`}
              >
                {item.title}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {step === 0 ? (
              <div className="space-y-4">
                <PhotoUploader
                  photoDataUrl={data.personal.photoDataUrl}
                  photoShape={data.personal.photoShape}
                  showPhoto={data.personal.showPhoto}
                  onChange={(patch) =>
                    onChange({
                      ...data,
                      personal: { ...data.personal, ...patch },
                    })
                  }
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <InputField
                    label="ФИО *"
                    value={data.personal.fullName}
                    onChange={(fullName) =>
                      onChange({
                        ...data,
                        personal: { ...data.personal, fullName },
                      })
                    }
                    placeholder="Алексей Соколов"
                  />
                  <InputField
                    label="Желаемая должность *"
                    value={data.personal.targetRole}
                    onChange={(targetRole) =>
                      onChange({
                        ...data,
                        personal: { ...data.personal, targetRole },
                      })
                    }
                    placeholder="Senior Frontend Engineer"
                  />
                  <InputField
                    label="Город"
                    value={data.personal.city}
                    onChange={(city) =>
                      onChange({
                        ...data,
                        personal: { ...data.personal, city },
                      })
                    }
                    placeholder="Москва"
                  />
                  <div className="flex items-end gap-4 pb-1.5 text-xs text-[var(--rf-ink)]">
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={Boolean(data.personal.remoteReady)}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            personal: {
                              ...data.personal,
                              remoteReady: e.target.checked,
                            },
                          })
                        }
                        className="accent-[var(--rf-accent)]"
                      />
                      Удалёнка
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={Boolean(data.personal.relocationReady)}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            personal: {
                              ...data.personal,
                              relocationReady: e.target.checked,
                            },
                          })
                        }
                        className="accent-[var(--rf-accent)]"
                      />
                      Релокация
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <InputField
                    label="Email"
                    type="email"
                    value={data.personal.email}
                    onChange={(email) =>
                      onChange({
                        ...data,
                        personal: { ...data.personal, email },
                      })
                    }
                    placeholder="name@example.ru"
                  />
                  <InputField
                    label="Телефон"
                    value={data.personal.phone}
                    onChange={(phone) =>
                      onChange({
                        ...data,
                        personal: { ...data.personal, phone },
                      })
                    }
                    placeholder="+7 (999) 000-00-00"
                  />
                  <InputField
                    label="Telegram"
                    value={data.personal.telegram ?? ""}
                    onChange={(telegram) =>
                      onChange({
                        ...data,
                        personal: { ...data.personal, telegram },
                      })
                    }
                    placeholder="@username"
                  />
                  <InputField
                    label="GitHub"
                    value={data.personal.github ?? ""}
                    onChange={(github) =>
                      onChange({
                        ...data,
                        personal: { ...data.personal, github },
                      })
                    }
                    placeholder="github.com/username"
                  />
                  <InputField
                    label="LinkedIn"
                    value={data.personal.linkedin ?? ""}
                    onChange={(linkedin) =>
                      onChange({
                        ...data,
                        personal: { ...data.personal, linkedin },
                      })
                    }
                    placeholder="linkedin.com/in/username"
                  />
                  <InputField
                    label="Личный сайт"
                    value={data.personal.website ?? ""}
                    onChange={(website) =>
                      onChange({
                        ...data,
                        personal: { ...data.personal, website },
                      })
                    }
                    placeholder="https://example.dev"
                  />
                </div>

                <div className="space-y-2 border-t border-[var(--rf-border)] pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--rf-ink)]">
                      Дополнительные ссылки и соцсети
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          personal: {
                            ...data.personal,
                            extraLinks: [
                              ...data.personal.extraLinks,
                              { id: createId("lnk"), label: "", url: "" },
                            ],
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--rf-accent)] hover:underline"
                    >
                      <Plus size={13} weight="bold" />
                      Добавить ссылку
                    </button>
                  </div>
                  {data.personal.extraLinks.map((lnk) => (
                    <div key={lnk.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={lnk.label}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            personal: {
                              ...data.personal,
                              extraLinks: data.personal.extraLinks.map((item) =>
                                item.id === lnk.id
                                  ? { ...item, label: e.target.value }
                                  : item
                              ),
                            },
                          })
                        }
                        placeholder="Behance"
                        className="w-28 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        value={lnk.url}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            personal: {
                              ...data.personal,
                              extraLinks: data.personal.extraLinks.map((item) =>
                                item.id === lnk.id
                                  ? { ...item, url: e.target.value }
                                  : item
                              ),
                            },
                          })
                        }
                        placeholder="https://..."
                        className="min-w-0 flex-1 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...data,
                            personal: {
                              ...data.personal,
                              extraLinks: data.personal.extraLinks.filter(
                                (item) => item.id !== lnk.id
                              ),
                            },
                          })
                        }
                        aria-label="Удалить ссылку"
                        className="rounded p-1 text-[var(--rf-muted)] hover:text-[var(--rf-danger)]"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="space-y-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--rf-ink)]">
                    Профессиональное описание (Summary)
                  </span>
                  <textarea
                    rows={6}
                    value={data.summary}
                    onChange={(e) =>
                      onChange({ ...data, summary: e.target.value })
                    }
                    placeholder="Кратко сформулируйте специализацию, ключевые достижения и сильные стороны…"
                    className="w-full rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] p-3 text-xs leading-relaxed text-[var(--rf-ink)] outline-none focus:border-[var(--rf-accent)]"
                  />
                </label>
                <p className="text-[11px] text-[var(--rf-muted)]">
                  Оптимальный объём: 3–5 предложений (250–450 символов). Текст
                  также можно править прямо на листе A4 справа.
                </p>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--rf-ink)]">
                    Опыт работы ({data.experience.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...data,
                        experience: [
                          {
                            id: createId("exp"),
                            company: "",
                            role: "",
                            location: "",
                            startDate: "",
                            endDate: "",
                            isCurrent: false,
                            description: "",
                            highlights: [""],
                          },
                          ...data.experience,
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md bg-[var(--rf-accent)] px-2.5 py-1 text-xs font-medium text-white hover:bg-[var(--rf-accent-hover)]"
                  >
                    <Plus size={13} weight="bold" />
                    Добавить место
                  </button>
                </div>

                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleExperienceDragEnd}
                >
                  <SortableContext
                    items={data.experience.map((e) => e.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-3">
                      {data.experience.map((exp) => (
                        <SortableItemShell
                          key={exp.id}
                          id={exp.id}
                          title={
                            exp.role || exp.company || "Новое место работы"
                          }
                          onDelete={() =>
                            onChange({
                              ...data,
                              experience: data.experience.filter(
                                (item) => item.id !== exp.id
                              ),
                            })
                          }
                        >
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <InputField
                              label="Должность"
                              value={exp.role}
                              onChange={(role) =>
                                onChange({
                                  ...data,
                                  experience: data.experience.map((item) =>
                                    item.id === exp.id
                                      ? { ...item, role }
                                      : item
                                  ),
                                })
                              }
                            />
                            <InputField
                              label="Компания"
                              value={exp.company}
                              onChange={(company) =>
                                onChange({
                                  ...data,
                                  experience: data.experience.map((item) =>
                                    item.id === exp.id
                                      ? { ...item, company }
                                      : item
                                  ),
                                })
                              }
                            />
                            <InputField
                              label="Начало"
                              value={exp.startDate}
                              placeholder="Март 2023"
                              onChange={(startDate) =>
                                onChange({
                                  ...data,
                                  experience: data.experience.map((item) =>
                                    item.id === exp.id
                                      ? { ...item, startDate }
                                      : item
                                  ),
                                })
                              }
                            />
                            <div className="space-y-1">
                              <InputField
                                label="Окончание"
                                value={exp.isCurrent ? "По наст. время" : exp.endDate}
                                placeholder="Декабрь 2025"
                                onChange={(endDate) =>
                                  onChange({
                                    ...data,
                                    experience: data.experience.map((item) =>
                                      item.id === exp.id
                                        ? {
                                            ...item,
                                            isCurrent: false,
                                            endDate,
                                          }
                                        : item
                                    ),
                                  })
                                }
                              />
                              <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--rf-muted)]">
                                <input
                                  type="checkbox"
                                  checked={exp.isCurrent}
                                  onChange={(e) =>
                                    onChange({
                                      ...data,
                                      experience: data.experience.map((item) =>
                                        item.id === exp.id
                                          ? {
                                              ...item,
                                              isCurrent: e.target.checked,
                                            }
                                          : item
                                      ),
                                    })
                                  }
                                  className="accent-[var(--rf-accent)]"
                                />
                                Работаю сейчас
                              </label>
                            </div>
                          </div>

                          <div className="mt-2.5 space-y-2">
                            <InputField
                              label="Город / контекст команды"
                              value={exp.location ?? ""}
                              onChange={(location) =>
                                onChange({
                                  ...data,
                                  experience: data.experience.map((item) =>
                                    item.id === exp.id
                                      ? { ...item, location }
                                      : item
                                  ),
                                })
                              }
                            />
                            <label className="block space-y-1">
                              <span className="text-[11px] font-medium text-[var(--rf-muted)]">
                                Краткое описание зоны ответственности
                              </span>
                              <textarea
                                rows={2}
                                value={exp.description ?? ""}
                                onChange={(e) =>
                                  onChange({
                                    ...data,
                                    experience: data.experience.map((item) =>
                                      item.id === exp.id
                                        ? {
                                            ...item,
                                            description: e.target.value,
                                          }
                                        : item
                                    ),
                                  })
                                }
                                className="w-full rounded-md border border-[var(--rf-border-strong)] px-2.5 py-1.5 text-xs"
                              />
                            </label>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-medium text-[var(--rf-muted)]">
                                  Обязанности и достижения
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onChange({
                                      ...data,
                                      experience: data.experience.map((item) =>
                                        item.id === exp.id
                                          ? {
                                              ...item,
                                              highlights: [
                                                ...item.highlights,
                                                "",
                                              ],
                                            }
                                          : item
                                      ),
                                    })
                                  }
                                  className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[var(--rf-accent)] hover:underline"
                                >
                                  <Plus size={12} weight="bold" />
                                  Пункт
                                </button>
                              </div>
                              {exp.highlights.map((bullet, bIdx) => (
                                <div
                                  key={`${exp.id}-b-${bIdx}`}
                                  className="flex items-start gap-1.5"
                                >
                                  <textarea
                                    rows={2}
                                    value={bullet}
                                    onChange={(e) =>
                                      onChange({
                                        ...data,
                                        experience: data.experience.map(
                                          (item) =>
                                            item.id === exp.id
                                              ? {
                                                  ...item,
                                                  highlights:
                                                    item.highlights.map(
                                                      (h, hIdx) =>
                                                        hIdx === bIdx
                                                          ? e.target.value
                                                          : h
                                                    ),
                                                }
                                              : item
                                        ),
                                      })
                                    }
                                    placeholder="Сократил время отклика API на 35% за счёт…"
                                    className="min-w-0 flex-1 rounded-md border border-[var(--rf-border-strong)] px-2.5 py-1 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onChange({
                                        ...data,
                                        experience: data.experience.map(
                                          (item) =>
                                            item.id === exp.id
                                              ? {
                                                  ...item,
                                                  highlights:
                                                    item.highlights.filter(
                                                      (_, hIdx) => hIdx !== bIdx
                                                    ),
                                                }
                                              : item
                                        ),
                                      })
                                    }
                                    aria-label="Удалить пункт достижения"
                                    className="mt-1 rounded p-1 text-[var(--rf-muted)] hover:text-[var(--rf-danger)]"
                                  >
                                    <Trash size={13} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        </SortableItemShell>
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--rf-ink)]">
                      Образование ({data.education.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          education: [
                            ...data.education,
                            {
                              id: createId("edu"),
                              institution: "",
                              degree: "",
                              field: "",
                              startDate: "",
                              endDate: "",
                              details: "",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--rf-accent)] hover:underline"
                    >
                      <Plus size={13} weight="bold" />
                      Добавить ВУЗ
                    </button>
                  </div>
                  {data.education.map((edu) => (
                    <div
                      key={edu.id}
                      className="space-y-2 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-3"
                    >
                      <div className="flex justify-between gap-2">
                        <span className="text-xs font-medium text-[var(--rf-ink)]">
                          {edu.institution || "Учебное заведение"}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...data,
                              education: data.education.filter(
                                (item) => item.id !== edu.id
                              ),
                            })
                          }
                          aria-label="Удалить образование"
                          className="text-[var(--rf-muted)] hover:text-[var(--rf-danger)]"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                      <InputField
                        label="Учебное заведение"
                        value={edu.institution}
                        onChange={(institution) =>
                          onChange({
                            ...data,
                            education: data.education.map((item) =>
                              item.id === edu.id
                                ? { ...item, institution }
                                : item
                            ),
                          })
                        }
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <InputField
                          label="Степень / квалификация"
                          value={edu.degree}
                          onChange={(degree) =>
                            onChange({
                              ...data,
                              education: data.education.map((item) =>
                                item.id === edu.id ? { ...item, degree } : item
                              ),
                            })
                          }
                        />
                        <InputField
                          label="Направление"
                          value={edu.field ?? ""}
                          onChange={(field) =>
                            onChange({
                              ...data,
                              education: data.education.map((item) =>
                                item.id === edu.id ? { ...item, field } : item
                              ),
                            })
                          }
                        />
                        <InputField
                          label="Начало"
                          value={edu.startDate}
                          onChange={(startDate) =>
                            onChange({
                              ...data,
                              education: data.education.map((item) =>
                                item.id === edu.id
                                  ? { ...item, startDate }
                                  : item
                              ),
                            })
                          }
                        />
                        <InputField
                          label="Окончание"
                          value={edu.endDate}
                          onChange={(endDate) =>
                            onChange({
                              ...data,
                              education: data.education.map((item) =>
                                item.id === edu.id ? { ...item, endDate } : item
                              ),
                            })
                          }
                        />
                      </div>
                      <InputField
                        label="Детали (отличие, тема диплома)"
                        value={edu.details ?? ""}
                        onChange={(details) =>
                          onChange({
                            ...data,
                            education: data.education.map((item) =>
                              item.id === edu.id ? { ...item, details } : item
                            ),
                          })
                        }
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 border-t border-[var(--rf-border)] pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--rf-ink)]">
                      Курсы ({data.courses.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          courses: [
                            ...data.courses,
                            {
                              id: createId("crs"),
                              title: "",
                              provider: "",
                              year: "",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--rf-accent)] hover:underline"
                    >
                      <Plus size={13} weight="bold" />
                      Добавить курс
                    </button>
                  </div>
                  {data.courses.map((course) => (
                    <div
                      key={course.id}
                      className="grid grid-cols-[1fr_1fr_72px_24px] items-end gap-2 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-2.5"
                    >
                      <InputField
                        label="Название"
                        value={course.title}
                        onChange={(title) =>
                          onChange({
                            ...data,
                            courses: data.courses.map((c) =>
                              c.id === course.id ? { ...c, title } : c
                            ),
                          })
                        }
                      />
                      <InputField
                        label="Платформа"
                        value={course.provider}
                        onChange={(provider) =>
                          onChange({
                            ...data,
                            courses: data.courses.map((c) =>
                              c.id === course.id ? { ...c, provider } : c
                            ),
                          })
                        }
                      />
                      <InputField
                        label="Год"
                        value={course.year}
                        onChange={(year) =>
                          onChange({
                            ...data,
                            courses: data.courses.map((c) =>
                              c.id === course.id ? { ...c, year } : c
                            ),
                          })
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...data,
                            courses: data.courses.filter(
                              (c) => c.id !== course.id
                            ),
                          })
                        }
                        aria-label="Удалить курс"
                        className="mb-1 rounded p-1 text-[var(--rf-muted)] hover:text-[var(--rf-danger)]"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 border-t border-[var(--rf-border)] pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--rf-ink)]">
                      Сертификаты ({data.certificates.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          certificates: [
                            ...data.certificates,
                            {
                              id: createId("cert"),
                              title: "",
                              issuer: "",
                              date: "",
                              credentialId: "",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--rf-accent)] hover:underline"
                    >
                      <Plus size={13} weight="bold" />
                      Добавить сертификат
                    </button>
                  </div>
                  {data.certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="space-y-2 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-2.5"
                    >
                      <div className="grid grid-cols-[1fr_24px] gap-2">
                        <InputField
                          label="Название сертификата"
                          value={cert.title}
                          onChange={(title) =>
                            onChange({
                              ...data,
                              certificates: data.certificates.map((c) =>
                                c.id === cert.id ? { ...c, title } : c
                              ),
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...data,
                              certificates: data.certificates.filter(
                                (c) => c.id !== cert.id
                              ),
                            })
                          }
                          aria-label="Удалить сертификат"
                          className="mt-5 rounded p-1 text-[var(--rf-muted)] hover:text-[var(--rf-danger)]"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <InputField
                          label="Кем выдан"
                          value={cert.issuer}
                          onChange={(issuer) =>
                            onChange({
                              ...data,
                              certificates: data.certificates.map((c) =>
                                c.id === cert.id ? { ...c, issuer } : c
                              ),
                            })
                          }
                        />
                        <InputField
                          label="Дата"
                          value={cert.date}
                          onChange={(date) =>
                            onChange({
                              ...data,
                              certificates: data.certificates.map((c) =>
                                c.id === cert.id ? { ...c, date } : c
                              ),
                            })
                          }
                        />
                        <InputField
                          label="ID / номер"
                          value={cert.credentialId ?? ""}
                          onChange={(credentialId) =>
                            onChange({
                              ...data,
                              certificates: data.certificates.map((c) =>
                                c.id === cert.id ? { ...c, credentialId } : c
                              ),
                            })
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--rf-ink)]">
                      Группы навыков ({data.skillGroups.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          skillGroups: [
                            ...data.skillGroups,
                            {
                              id: createId("sk"),
                              category: "Ключевые навыки",
                              items: [],
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--rf-accent)] hover:underline"
                    >
                      <Plus size={13} weight="bold" />
                      Добавить группу
                    </button>
                  </div>
                  {data.skillGroups.map((group) => {
                    const draft = skillDrafts[group.id] ?? "";
                    const addSkill = () => {
                      const tokens = draft
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean);
                      if (tokens.length === 0) return;
                      onChange({
                        ...data,
                        skillGroups: data.skillGroups.map((g) =>
                          g.id === group.id
                            ? {
                                ...g,
                                items: Array.from(
                                  new Set([...g.items, ...tokens])
                                ),
                              }
                            : g
                        ),
                      });
                      setSkillDrafts((prev) => ({ ...prev, [group.id]: "" }));
                    };

                    return (
                      <div
                        key={group.id}
                        className="space-y-2.5 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-3"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={group.category}
                            onChange={(e) =>
                              onChange({
                                ...data,
                                skillGroups: data.skillGroups.map((g) =>
                                  g.id === group.id
                                    ? { ...g, category: e.target.value }
                                    : g
                                ),
                              })
                            }
                            placeholder="Категория (напр. Frontend)"
                            className="min-w-0 flex-1 rounded-md border border-[var(--rf-border-strong)] px-2.5 py-1 text-xs font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...data,
                                skillGroups: data.skillGroups.filter(
                                  (g) => g.id !== group.id
                                ),
                              })
                            }
                            aria-label="Удалить группу навыков"
                            className="rounded p-1 text-[var(--rf-muted)] hover:text-[var(--rf-danger)]"
                          >
                            <Trash size={14} />
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {group.items.map((skill) => (
                            <span
                              key={skill}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--rf-border)] bg-[var(--rf-desk)] px-2 py-0.5 text-xs text-[var(--rf-ink)]"
                            >
                              {skill}
                              <button
                                type="button"
                                onClick={() =>
                                  onChange({
                                    ...data,
                                    skillGroups: data.skillGroups.map((g) =>
                                      g.id === group.id
                                        ? {
                                            ...g,
                                            items: g.items.filter(
                                              (i) => i !== skill
                                            ),
                                          }
                                        : g
                                    ),
                                  })
                                }
                                aria-label={`Удалить навык ${skill}`}
                                className="text-[var(--rf-faint)] hover:text-[var(--rf-danger)]"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>

                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={draft}
                            onChange={(e) =>
                              setSkillDrafts((prev) => ({
                                ...prev,
                                [group.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addSkill();
                              }
                            }}
                            placeholder="Навык через Enter или запятую…"
                            className="min-w-0 flex-1 rounded-md border border-[var(--rf-border-strong)] px-2.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={addSkill}
                            className="rounded-md border border-[var(--rf-border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
                          >
                            Добавить
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2.5 border-t border-[var(--rf-border)] pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--rf-ink)]">
                      Языки ({data.languages.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          languages: [
                            ...data.languages,
                            {
                              id: createId("lang"),
                              name: "",
                              level: "B2 — Выше среднего",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--rf-accent)] hover:underline"
                    >
                      <Plus size={13} weight="bold" />
                      Добавить язык
                    </button>
                  </div>
                  {data.languages.map((lang) => (
                    <div
                      key={lang.id}
                      className="flex items-center gap-2 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-2.5"
                    >
                      <input
                        type="text"
                        value={lang.name}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            languages: data.languages.map((l) =>
                              l.id === lang.id
                                ? { ...l, name: e.target.value }
                                : l
                            ),
                          })
                        }
                        placeholder="Английский"
                        className="w-32 rounded-md border border-[var(--rf-border-strong)] px-2 py-1 text-xs"
                      />
                      <input
                        type="text"
                        value={lang.level}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            languages: data.languages.map((l) =>
                              l.id === lang.id
                                ? { ...l, level: e.target.value }
                                : l
                            ),
                          })
                        }
                        placeholder="C1 — Продвинутый"
                        className="min-w-0 flex-1 rounded-md border border-[var(--rf-border-strong)] px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...data,
                            languages: data.languages.filter(
                              (l) => l.id !== lang.id
                            ),
                          })
                        }
                        aria-label="Удалить язык"
                        className="rounded p-1 text-[var(--rf-muted)] hover:text-[var(--rf-danger)]"
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {step === 5 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--rf-ink)]">
                    Проекты и кейсы ({data.projects.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...data,
                        projects: [
                          ...data.projects,
                          {
                            id: createId("proj"),
                            title: "",
                            role: "",
                            period: "",
                            stack: [],
                            description: "",
                            outcome: "",
                            url: "",
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md bg-[var(--rf-accent)] px-2.5 py-1 text-xs font-medium text-white hover:bg-[var(--rf-accent-hover)]"
                  >
                    <Plus size={13} weight="bold" />
                    Добавить проект
                  </button>
                </div>

                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleProjectDragEnd}
                >
                  <SortableContext
                    items={data.projects.map((p) => p.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-3">
                      {data.projects.map((proj) => (
                        <SortableItemShell
                          key={proj.id}
                          id={proj.id}
                          title={proj.title || "Новый проект"}
                          onDelete={() =>
                            onChange({
                              ...data,
                              projects: data.projects.filter(
                                (p) => p.id !== proj.id
                              ),
                            })
                          }
                        >
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <InputField
                              label="Название"
                              value={proj.title}
                              onChange={(title) =>
                                onChange({
                                  ...data,
                                  projects: data.projects.map((p) =>
                                    p.id === proj.id ? { ...p, title } : p
                                  ),
                                })
                              }
                            />
                            <InputField
                              label="Роль"
                              value={proj.role ?? ""}
                              onChange={(role) =>
                                onChange({
                                  ...data,
                                  projects: data.projects.map((p) =>
                                    p.id === proj.id ? { ...p, role } : p
                                  ),
                                })
                              }
                            />
                            <InputField
                              label="Период"
                              value={proj.period ?? ""}
                              onChange={(period) =>
                                onChange({
                                  ...data,
                                  projects: data.projects.map((p) =>
                                    p.id === proj.id ? { ...p, period } : p
                                  ),
                                })
                              }
                            />
                            <InputField
                              label="Ссылка"
                              value={proj.url ?? ""}
                              onChange={(url) =>
                                onChange({
                                  ...data,
                                  projects: data.projects.map((p) =>
                                    p.id === proj.id ? { ...p, url } : p
                                  ),
                                })
                              }
                            />
                          </div>
                          <div className="mt-2.5 space-y-2">
                            <InputField
                              label="Стек (через запятую)"
                              value={proj.stack.join(", ")}
                              onChange={(raw) =>
                                onChange({
                                  ...data,
                                  projects: data.projects.map((p) =>
                                    p.id === proj.id
                                      ? {
                                          ...p,
                                          stack: raw
                                            .split(",")
                                            .map((s) => s.trim())
                                            .filter(Boolean),
                                        }
                                      : p
                                  ),
                                })
                              }
                            />
                            <label className="block space-y-1">
                              <span className="text-[11px] font-medium text-[var(--rf-muted)]">
                                Описание
                              </span>
                              <textarea
                                rows={2}
                                value={proj.description}
                                onChange={(e) =>
                                  onChange({
                                    ...data,
                                    projects: data.projects.map((p) =>
                                      p.id === proj.id
                                        ? { ...p, description: e.target.value }
                                        : p
                                    ),
                                  })
                                }
                                className="w-full rounded-md border border-[var(--rf-border-strong)] px-2.5 py-1.5 text-xs"
                              />
                            </label>
                            <InputField
                              label="Результат / метрика"
                              value={proj.outcome ?? ""}
                              onChange={(outcome) =>
                                onChange({
                                  ...data,
                                  projects: data.projects.map((p) =>
                                    p.id === proj.id ? { ...p, outcome } : p
                                  ),
                                })
                              }
                            />
                          </div>
                        </SortableItemShell>
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>
            ) : null}

            {step === 6 ? (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--rf-ink)]">
                      Рекомендации ({data.recommendations.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          recommendations: [
                            ...data.recommendations,
                            {
                              id: createId("rec"),
                              author: "",
                              position: "",
                              text: "",
                              contact: "",
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--rf-accent)] hover:underline"
                    >
                      <Plus size={13} weight="bold" />
                      Добавить отзыв
                    </button>
                  </div>
                  {data.recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className="space-y-2 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[var(--rf-ink)]">
                          {rec.author || "Рекомендация"}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...data,
                              recommendations: data.recommendations.filter(
                                (r) => r.id !== rec.id
                              ),
                            })
                          }
                          aria-label="Удалить рекомендацию"
                          className="text-[var(--rf-muted)] hover:text-[var(--rf-danger)]"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <InputField
                          label="Автор"
                          value={rec.author}
                          onChange={(author) =>
                            onChange({
                              ...data,
                              recommendations: data.recommendations.map((r) =>
                                r.id === rec.id ? { ...r, author } : r
                              ),
                            })
                          }
                        />
                        <InputField
                          label="Должность / компания"
                          value={rec.position}
                          onChange={(position) =>
                            onChange({
                              ...data,
                              recommendations: data.recommendations.map((r) =>
                                r.id === rec.id ? { ...r, position } : r
                              ),
                            })
                          }
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={rec.text}
                        onChange={(e) =>
                          onChange({
                            ...data,
                            recommendations: data.recommendations.map((r) =>
                              r.id === rec.id
                                ? { ...r, text: e.target.value }
                                : r
                            ),
                          })
                        }
                        placeholder="Текст рекомендации…"
                        className="w-full rounded-md border border-[var(--rf-border-strong)] px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 border-t border-[var(--rf-border)] pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--rf-ink)]">
                      Пользовательские разделы ({data.customSections.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...data,
                          customSections: [
                            ...data.customSections,
                            {
                              id: createId("csec"),
                              title: "Публикации и выступления",
                              items: [
                                {
                                  id: createId("citem"),
                                  heading: "",
                                  subheading: "",
                                  body: "",
                                },
                              ],
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--rf-accent)] hover:underline"
                    >
                      <Plus size={13} weight="bold" />
                      Новый раздел
                    </button>
                  </div>
                  {data.customSections.map((sec) => (
                    <div
                      key={sec.id}
                      className="space-y-2 rounded-lg border border-[var(--rf-border)] bg-[var(--rf-surface)] p-3"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={sec.title}
                          onChange={(e) =>
                            onChange({
                              ...data,
                              customSections: data.customSections.map((cs) =>
                                cs.id === sec.id
                                  ? { ...cs, title: e.target.value }
                                  : cs
                              ),
                            })
                          }
                          className="min-w-0 flex-1 rounded-md border border-[var(--rf-border-strong)] px-2.5 py-1 text-xs font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...data,
                              customSections: data.customSections.filter(
                                (cs) => cs.id !== sec.id
                              ),
                            })
                          }
                          aria-label="Удалить пользовательский раздел"
                          className="rounded p-1 text-[var(--rf-muted)] hover:text-[var(--rf-danger)]"
                        >
                          <Trash size={14} />
                        </button>
                      </div>
                      {sec.items.map((item) => (
                        <div
                          key={item.id}
                          className="space-y-1.5 rounded border border-[var(--rf-border)] bg-[var(--rf-desk)]/40 p-2"
                        >
                          <InputField
                            label="Заголовок"
                            value={item.heading}
                            onChange={(heading) =>
                              onChange({
                                ...data,
                                customSections: data.customSections.map((cs) =>
                                  cs.id === sec.id
                                    ? {
                                        ...cs,
                                        items: cs.items.map((it) =>
                                          it.id === item.id
                                            ? { ...it, heading }
                                            : it
                                        ),
                                      }
                                    : cs
                                ),
                              })
                            }
                          />
                          <textarea
                            rows={2}
                            value={item.body}
                            onChange={(e) =>
                              onChange({
                                ...data,
                                customSections: data.customSections.map((cs) =>
                                  cs.id === sec.id
                                    ? {
                                        ...cs,
                                        items: cs.items.map((it) =>
                                          it.id === item.id
                                            ? { ...it, body: e.target.value }
                                            : it
                                        ),
                                      }
                                    : cs
                                ),
                              })
                            }
                            placeholder="Описание…"
                            className="w-full rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2 py-1 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between border-t border-[var(--rf-border)] bg-[var(--rf-surface)] px-4 py-2.5">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--rf-border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)] disabled:opacity-40"
            >
              <ArrowLeft size={13} />
              Назад
            </button>
            <span className="text-[11px] text-[var(--rf-muted)]">
              Шаг {step + 1} из {WIZARD_STEPS.length}
            </span>
            <button
              type="button"
              disabled={step === WIZARD_STEPS.length - 1}
              onClick={() =>
                setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1))
              }
              className="inline-flex items-center gap-1 rounded-md bg-[var(--rf-ink)] px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-40"
            >
              Далее
              <ArrowRight size={13} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
