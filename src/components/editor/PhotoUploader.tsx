"use client";

import { useRef, useState } from "react";
import { Camera, Check, Eye, EyeSlash, Trash, X } from "@phosphor-icons/react";
import type { PhotoShape } from "@/types/resume";

interface PhotoUploaderProps {
  photoDataUrl?: string;
  photoShape: PhotoShape;
  showPhoto: boolean;
  onChange: (patch: {
    photoDataUrl?: string;
    photoShape?: PhotoShape;
    showPhoto?: boolean;
  }) => void;
}

export function PhotoUploader({
  photoDataUrl,
  photoShape,
  showPhoto,
  onChange,
}: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCropSource(reader.result);
        setZoom(1);
        setOffsetX(0);
        setOffsetY(0);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  }

  function applyCrop() {
    if (!cropSource) return;
    const img = new window.Image();
    img.onload = () => {
      const size = 320;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const minSide = Math.min(img.width, img.height);
      const cropSide = minSide / zoom;
      const maxShiftX = (img.width - cropSide) / 2;
      const maxShiftY = (img.height - cropSide) / 2;

      const sx = Math.max(
        0,
        Math.min(
          img.width - cropSide,
          (img.width - cropSide) / 2 + (offsetX / 100) * maxShiftX
        )
      );
      const sy = Math.max(
        0,
        Math.min(
          img.height - cropSide,
          (img.height - cropSide) / 2 + (offsetY / 100) * maxShiftY
        )
      );

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, size, size);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
      onChange({ photoDataUrl: dataUrl, showPhoto: true });
      setCropSource(null);
    };
    img.src = cropSource;
  }

  const shapeClass =
    photoShape === "circle"
      ? "rounded-full"
      : photoShape === "rounded"
        ? "rounded-xl"
        : "rounded-sm";

  return (
    <div className="rounded-lg border border-[var(--rf-border)] bg-[var(--rf-desk)]/45 p-3">
      <div className="flex items-center gap-3.5">
        <div
          className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] ${shapeClass}`}
        >
          {photoDataUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={photoDataUrl}
              alt="Фото кандидата"
              className="h-full w-full object-cover"
            />
          ) : (
            <Camera size={22} className="text-[var(--rf-faint)]" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2.5 py-1 text-xs font-medium text-[var(--rf-ink)] hover:bg-[var(--rf-subtle)]"
            >
              {photoDataUrl ? "Заменить фото" : "Загрузить фото"}
            </button>
            {photoDataUrl ? (
              <>
                <button
                  type="button"
                  onClick={() => onChange({ showPhoto: !showPhoto })}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] px-2 py-1 text-xs text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
                >
                  {showPhoto ? <Eye size={13} /> : <EyeSlash size={13} />}
                  {showPhoto ? "Показано" : "Скрыто"}
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ photoDataUrl: undefined })}
                  aria-label="Удалить фото"
                  className="rounded-md p-1 text-[var(--rf-muted)] hover:bg-[var(--rf-danger-soft)] hover:text-[var(--rf-danger)]"
                >
                  <Trash size={14} />
                </button>
              </>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[var(--rf-muted)]">
            <span>Форма:</span>
            {(
              [
                ["circle", "Круг"],
                ["rounded", "Скругл."],
                ["rect", "Прямоуг."],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => onChange({ photoShape: value })}
                className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  photoShape === value
                    ? "bg-[var(--rf-accent)] text-white"
                    : "bg-[var(--rf-surface)] text-[var(--rf-muted)] hover:text-[var(--rf-ink)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {cropSource ? (
        <div className="mt-3 space-y-2.5 rounded-lg border border-[var(--rf-border-strong)] bg-[var(--rf-surface)] p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--rf-ink)]">
              Кадрирование фото
            </span>
            <button
              type="button"
              onClick={() => setCropSource(null)}
              aria-label="Отменить кадрирование"
              className="rounded p-1 text-[var(--rf-muted)] hover:bg-[var(--rf-subtle)]"
            >
              <X size={14} />
            </button>
          </div>
          <div className="flex items-center gap-4">
            <div
              className={`relative h-24 w-24 shrink-0 overflow-hidden border border-[var(--rf-border-strong)] bg-zinc-100 ${shapeClass}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cropSource}
                alt="Предпросмотр кадра"
                className="h-full w-full object-cover"
                style={{
                  transform: `scale(${zoom}) translate(${-offsetX * 0.2}%, ${-offsetY * 0.2}%)`,
                }}
              />
            </div>
            <div className="flex-1 space-y-1.5 text-[11px] text-[var(--rf-muted)]">
              <label className="block">
                Масштаб ({zoom.toFixed(1)}×)
                <input
                  type="range"
                  min={1}
                  max={2.4}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-[var(--rf-accent)]"
                />
              </label>
              <label className="block">
                Сдвиг по горизонтали
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={5}
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  className="w-full accent-[var(--rf-accent)]"
                />
              </label>
              <label className="block">
                Сдвиг по вертикали
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={5}
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="w-full accent-[var(--rf-accent)]"
                />
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCropSource(null)}
              className="rounded-md border border-[var(--rf-border-strong)] px-2.5 py-1 text-xs text-[var(--rf-ink)]"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={applyCrop}
              className="inline-flex items-center gap-1 rounded-md bg-[var(--rf-accent)] px-3 py-1 text-xs font-medium text-white hover:bg-[var(--rf-accent-hover)]"
            >
              <Check size={13} weight="bold" />
              Применить
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
