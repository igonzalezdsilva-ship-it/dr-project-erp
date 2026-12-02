"use client";

import React, { useMemo, useState } from "react";
import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  format,
  isSameDay,
  isSunday,
  max as maxDate,
} from "date-fns";
import { es } from "date-fns/locale";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import {
  StageId,
  WorkflowStageConfig,
  calculateDeliveryPromise,
  countBusinessDaysBetween,
  parseLocalDate,
} from "@/lib/business-days";
import { WorkOrderRecord } from "@/lib/work-orders";

export type GanttPhaseStatus = "EN_TIEMPO" | "FUERA_DE_META" | "PENDIENTE";

interface GanttRowModel {
  stage: StageId;
  exactLabel: string;
  metaRangeLabel: string;
  startDate: Date;
  targetEndDate: Date;
  visualEndDate: Date;
  targetBusinessDays: number;
  elapsedBusinessDays: number;
  status: GanttPhaseStatus;
  statusLabel: string;
  startColIndex: number;
  endColIndex: number;
}

const EXACT_STAGE_LABELS: Record<StageId, string> = {
  0: "0 · Creación O.T.",
  1: "1 · Visita 0",
  2: "2 · Desarrollo",
  3: "3 · Compras",
  4: "4 · Fabricación",
  5: "5 · Instalación",
  6: "6 · Terminado",
};

const DAY_COL_WIDTH_PX = 44;
const LEFT_AXIS_WIDTH_PX = 220;

function capitalizeFirst(text: string): string {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function ProjectGantt({
  order,
  stagesConfig,
  referenceTodayInput = "2026-11-18",
}: {
  order: WorkOrderRecord;
  stagesConfig: readonly WorkflowStageConfig[];
  referenceTodayInput?: Date | string;
}) {
  const [hoveredStage, setHoveredStage] = useState<StageId | null>(null);

  const referenceToday = useMemo(
    () => parseLocalDate(referenceTodayInput),
    [referenceTodayInput]
  );

  const deliverySchedule = useMemo(
    () => calculateDeliveryPromise(order.saleDate, stagesConfig),
    [order.saleDate, stagesConfig]
  );

  // Construir el rango completo de días del Eje Horizontal (X)
  const { timelineDays, monthGroups, todayColIndex, rows } = useMemo(() => {
    const startDate = parseLocalDate(deliverySchedule.fechaVenta);
    const promisedEndDate = parseLocalDate(deliverySchedule.fechaEntrega);

    // Si la orden está atrasada o la fecha actual supera la fecha prometida, extendemos el eje X
    const hasDelayExtension =
      order.scheduleAlert === "RETRASADO" ||
      order.scheduleAlert === "ADVERTENCIA";

    const projectedEndDate = hasDelayExtension
      ? maxDate([promisedEndDate, addDays(referenceToday, 4)])
      : promisedEndDate;

    const finalTimelineEnd = maxDate([promisedEndDate, projectedEndDate]);

    const days = eachDayOfInterval({
      start: startDate,
      end: finalTimelineEnd,
    });

    // Agrupar por Mes / Año para el nivel superior del encabezado X
    const groups: Array<{ key: string; label: string; count: number }> = [];
    for (const day of days) {
      const rawMonth = format(day, "MMMM yyyy", { locale: es });
      const label = capitalizeFirst(rawMonth);
      const lastGroup = groups[groups.length - 1];
      if (lastGroup && lastGroup.key === label) {
        lastGroup.count += 1;
      } else {
        groups.push({ key: label, label, count: 1 });
      }
    }

    const foundTodayIndex = days.findIndex((d) => isSameDay(d, referenceToday));

    // Construir cada fila del Eje Y (Fases 0 a 6)
    const builtRows: GanttRowModel[] = deliverySchedule.stages.map((st) => {
      const stageStart = parseLocalDate(st.startDate);
      const stageTargetEnd = parseLocalDate(st.endDate);
      const targetDays = st.isTerminal ? 1 : Math.max(1, st.businessDays);

      const metaRangeLabel = st.isTerminal
        ? `Meta: Día ${st.startDay}+`
        : `Meta: Días ${st.startDay} – ${st.endDay}`;

      let status: GanttPhaseStatus = "PENDIENTE";
      let statusLabel = "Pendiente";
      let elapsedDays = 0;
      let visualEnd = stageTargetEnd;

      if (st.stage < order.currentStage || order.currentStage === 6) {
        // Fase ya completada
        status = "EN_TIEMPO";
        statusLabel = "En tiempo";
        elapsedDays = st.isTerminal ? 1 : st.businessDays;
        visualEnd = stageTargetEnd;
      } else if (st.stage === order.currentStage) {
        // Fase actualmente en ejecución
        const rawElapsed = Math.max(
          1,
          countBusinessDaysBetween(stageStart, referenceToday)
        );

        const isOverTarget =
          rawElapsed > targetDays ||
          referenceToday > stageTargetEnd ||
          order.scheduleAlert === "RETRASADO";

        if (isOverTarget) {
          status = "FUERA_DE_META";
          statusLabel = "Fuera de tiempo meta";
          elapsedDays = Math.max(rawElapsed, targetDays + 2);
          visualEnd = maxDate([stageTargetEnd, referenceToday]);
        } else {
          status = "EN_TIEMPO";
          statusLabel = "En tiempo";
          elapsedDays = Math.min(rawElapsed, targetDays);
          visualEnd = stageTargetEnd;
        }
      } else {
        // Fase futura (st.stage > order.currentStage)
        if (
          referenceToday > stageTargetEnd &&
          order.scheduleAlert === "RETRASADO"
        ) {
          status = "FUERA_DE_META";
          statusLabel = "Fuera de tiempo meta";
          elapsedDays = 0;
        } else {
          status = "PENDIENTE";
          statusLabel = "Pendiente / Programada";
          elapsedDays = 0;
        }
      }

      const rawStartIdx = differenceInCalendarDays(stageStart, startDate);
      const rawEndIdx = differenceInCalendarDays(visualEnd, startDate);

      const startColIndex = Math.max(
        0,
        Math.min(days.length - 1, rawStartIdx)
      );
      const endColIndex = Math.max(
        startColIndex,
        Math.min(days.length - 1, rawEndIdx)
      );

      return {
        stage: st.stage,
        exactLabel: EXACT_STAGE_LABELS[st.stage],
        metaRangeLabel,
        startDate: stageStart,
        targetEndDate: stageTargetEnd,
        visualEndDate: visualEnd,
        targetBusinessDays: st.isTerminal ? 1 : st.businessDays,
        elapsedBusinessDays: elapsedDays,
        status,
        statusLabel,
        startColIndex,
        endColIndex,
      };
    });

    return {
      timelineDays: days,
      monthGroups: groups,
      todayColIndex: foundTodayIndex,
      rows: builtRows,
    };
  }, [deliverySchedule, order, referenceToday]);

  const totalColumns = timelineDays.length;
  const gridTemplateColumns = `${LEFT_AXIS_WIDTH_PX}px repeat(${totalColumns}, ${DAY_COL_WIDTH_PX}px)`;

  return (
    <div className="overflow-hidden rounded-xl border border-[#E5E5EA] bg-[#FFFFFF] tabular-nums">
      {/* Contenedor desplazable horizontalmente con Eje Y fijo a la izquierda y Eje X fijo arriba */}
      <div className="relative max-h-[620px] overflow-auto">
        <div
          className="relative min-w-max"
          style={{
            width: `${LEFT_AXIS_WIDTH_PX + totalColumns * DAY_COL_WIDTH_PX}px`,
          }}
        >
          {/* LÍNEA VERTICAL DE REFERENCIA PARA EL DÍA "HOY" */}
          {todayColIndex >= 0 && (
            <div
              aria-label="Indicador fecha Hoy"
              className="pointer-events-none absolute top-0 bottom-0 z-20"
              style={{
                left: `${
                  LEFT_AXIS_WIDTH_PX +
                  todayColIndex * DAY_COL_WIDTH_PX +
                  DAY_COL_WIDTH_PX / 2
                }px`,
              }}
            >
              <div className="h-full w-px bg-[#1D1D1F]" />
              <span className="absolute top-1.5 -translate-x-1/2 whitespace-nowrap rounded bg-[#1D1D1F] px-1.5 py-0.5 text-[10px] font-semibold text-[#FFFFFF]">
                Hoy · {format(referenceToday, "d MMM", { locale: es })}
              </span>
            </div>
          )}

          {/* ENCABEZADO DEL EJE HORIZONTAL (X) — STICKY TOP-0 */}
          <div className="sticky top-0 z-30 border-b border-[#E5E5EA] bg-[#FFFFFF]">
            {/* Nivel 1: Mes / Año */}
            <div
              className="grid border-b border-[#E5E5EA]"
              style={{ gridTemplateColumns }}
            >
              <div className="sticky left-0 z-40 flex items-center border-r border-[#E5E5EA] bg-[#F5F5F7] px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                Fases del Flujo (0 – 6)
              </div>

              {monthGroups.map((group) => (
                <div
                  key={group.key}
                  style={{ gridColumn: `span ${group.count}` }}
                  className="border-r border-[#E5E5EA] bg-[#F5F5F7]/60 px-3 py-2 text-xs font-semibold tracking-tight text-[#1D1D1F] last:border-r-0"
                >
                  {group.label}
                </div>
              ))}
            </div>

            {/* Nivel 2: Días (18 Nov, 19 Nov...) + Sombreado de Domingos */}
            <div className="grid" style={{ gridTemplateColumns }}>
              <div className="sticky left-0 z-40 flex items-center justify-between border-r border-[#E5E5EA] bg-[#FFFFFF] px-4 py-2 text-[11px] font-medium text-[#6E6E73]">
                <span>Etapa / Meta Hábiles</span>
                <span>Lun–Sáb</span>
              </div>

              {timelineDays.map((day, idx) => {
                const sunday = isSunday(day);
                const isToday = idx === todayColIndex;
                const dayNumberMonth = format(day, "dd MMM", { locale: es });
                const weekdayShort = capitalizeFirst(
                  format(day, "ccccc", { locale: es })
                );

                return (
                  <div
                    key={day.toISOString()}
                    title={
                      sunday
                        ? `${format(day, "EEEE d 'de' MMMM yyyy", { locale: es })} (Domingo — No hábil)`
                        : format(day, "EEEE d 'de' MMMM yyyy", { locale: es })
                    }
                    className={`flex flex-col items-center justify-center border-r border-[#E5E5EA] py-1.5 text-center last:border-r-0 ${
                      sunday
                        ? "bg-zinc-50/80 text-[#86868B]"
                        : isToday
                          ? "bg-[#F5F5F7] font-semibold text-[#1D1D1F]"
                          : "bg-[#FFFFFF] text-[#6E6E73]"
                    }`}
                  >
                    <span className="text-[10px] font-medium">
                      {weekdayShort}
                    </span>
                    <span className="text-[10px] font-semibold leading-tight text-[#1D1D1F]">
                      {dayNumberMonth}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* FILAS DE LA MATRIZ (FASES 0 A 6) */}
          <div className="divide-y divide-[#E5E5EA]">
            {rows.map((row) => {
              const isCurrentStage = order.currentStage === row.stage;
              const isHovered = hoveredStage === row.stage;
              const spanCols = Math.max(
                1,
                row.endColIndex - row.startColIndex + 1
              );

              // Estilos según las 3 reglas estrictas: Verde (En tiempo), Ámbar (Fuera de tiempo meta), Neutro (Pendiente)
              let barContainerStyle =
                "border border-dashed border-[#D1D1D6] bg-[#F5F5F7] text-[#6E6E73]";
              let indicatorDotStyle = "bg-[#86868B]";

              if (row.status === "EN_TIEMPO") {
                barContainerStyle =
                  "border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]";
                indicatorDotStyle = "bg-[#16A34A]";
              } else if (row.status === "FUERA_DE_META") {
                barContainerStyle =
                  "border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]";
                indicatorDotStyle = "bg-[#D97706]";
              }

              return (
                <div
                  key={row.stage}
                  className="grid items-stretch transition-colors hover:bg-[#F5F5F7]/30"
                  style={{ gridTemplateColumns }}
                >
                  {/* EJE VERTICAL (Y) — COLUMNA IZQUIERDA FIJA (sticky left-0) */}
                  <div
                    className={`sticky left-0 z-20 flex flex-col justify-center border-r border-[#E5E5EA] px-4 py-3.5 ${
                      isCurrentStage ? "bg-[#F5F5F7]" : "bg-[#FFFFFF]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1D1D1F]">
                        {row.exactLabel}
                      </span>
                      {isCurrentStage && (
                        <span className="rounded border border-[#E5E5EA] bg-[#FFFFFF] px-1.5 py-0.5 text-[10px] font-semibold text-[#1D1D1F]">
                          Actual
                        </span>
                      )}
                    </div>
                    <span className="mt-0.5 text-[11px] text-[#6E6E73] tabular-nums">
                      {row.metaRangeLabel}
                    </span>
                  </div>

                  {/* CELDAS DEL EJE HORIZONTAL + CAPA DE LA BARRA DE TAREA */}
                  <div
                    className="relative grid items-center"
                    style={{
                      gridColumn: `2 / span ${totalColumns}`,
                      gridTemplateColumns: `repeat(${totalColumns}, ${DAY_COL_WIDTH_PX}px)`,
                    }}
                  >
                    {/* Celdas guía de fondo (con sombreado sutil en domingos) */}
                    {timelineDays.map((day) => {
                      const sunday = isSunday(day);
                      return (
                        <div
                          key={day.toISOString()}
                          className={`h-16 border-r border-[#E5E5EA] last:border-r-0 ${
                            sunday ? "bg-zinc-50/80" : ""
                          }`}
                        />
                      );
                    })}

                    {/* Barra horizontal posicionada entre Fecha Inicio y Fecha Fin */}
                    <div
                      onMouseEnter={() => setHoveredStage(row.stage)}
                      onMouseLeave={() => setHoveredStage(null)}
                      style={{
                        left: `${row.startColIndex * DAY_COL_WIDTH_PX + 4}px`,
                        width: `${Math.max(
                          DAY_COL_WIDTH_PX - 8,
                          spanCols * DAY_COL_WIDTH_PX - 8
                        )}px`,
                      }}
                      className={`group absolute top-1/2 flex h-9 -translate-y-1/2 cursor-pointer items-center justify-between rounded-lg px-2.5 text-xs font-medium transition-all ${
                        isHovered ? "z-40" : "z-10"
                      } ${barContainerStyle}`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${indicatorDotStyle}`}
                        />
                        <span className="truncate font-semibold">
                          {row.exactLabel}
                        </span>
                      </div>

                      {spanCols >= 3 && (
                        <span className="ml-2 shrink-0 text-[11px] font-medium opacity-90 tabular-nums">
                          {row.stage === 6
                            ? format(row.startDate, "dd MMM", { locale: es })
                            : `${row.elapsedBusinessDays}/${row.targetBusinessDays}d`}
                        </span>
                      )}

                      {/* TOOLTIP MINIMALISTA AL PASAR EL CURSOR (SIN RECORTE EN FILAS SUPERIORES NI BORDES) */}
                      {isHovered && (
                        <div
                          role="tooltip"
                          className={`pointer-events-none absolute z-50 w-64 rounded-xl bg-[#1D1D1F] p-3 text-[11px] text-[#FFFFFF] shadow-sm tabular-nums ${
                            row.stage <= 2
                              ? "top-full mt-2"
                              : "bottom-full mb-2"
                          } ${
                            row.startColIndex <= 3
                              ? "left-0"
                              : row.endColIndex >= totalColumns - 4
                                ? "right-0"
                                : "left-1/2 -translate-x-1/2"
                          }`}
                        >
                          <div className="flex items-center justify-between border-b border-[#333336] pb-1.5 font-semibold">
                            <span>{row.exactLabel}</span>
                            <span
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] ${
                                row.status === "EN_TIEMPO"
                                  ? "bg-[#16A34A]/25 text-[#BBF7D0]"
                                  : row.status === "FUERA_DE_META"
                                    ? "bg-[#D97706]/25 text-[#FDE68A]"
                                    : "bg-[#333336] text-[#E5E5EA]"
                              }`}
                            >
                              {row.status === "EN_TIEMPO" ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : row.status === "FUERA_DE_META" ? (
                                <AlertTriangle className="h-3 w-3" />
                              ) : (
                                <Clock className="h-3 w-3" />
                              )}
                              {row.statusLabel}
                            </span>
                          </div>

                          <div className="mt-2 space-y-1 text-[#E5E5EA]">
                            <div className="flex justify-between">
                              <span className="text-[#86868B]">
                                Fecha inicio:
                              </span>
                              <span className="font-medium text-[#FFFFFF]">
                                {format(row.startDate, "dd MMM yyyy", {
                                  locale: es,
                                })}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[#86868B]">
                                Fecha fin meta:
                              </span>
                              <span className="font-medium text-[#FFFFFF]">
                                {format(row.targetEndDate, "dd MMM yyyy", {
                                  locale: es,
                                })}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[#86868B]">
                                Días transcurridos vs. meta:
                              </span>
                              <span className="font-semibold text-[#FFFFFF]">
                                {row.elapsedBusinessDays} /{" "}
                                {row.targetBusinessDays} días hábiles
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
