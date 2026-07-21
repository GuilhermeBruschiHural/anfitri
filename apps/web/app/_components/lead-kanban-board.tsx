'use client';

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LEAD_TEMPERATURE_LABEL } from '@imobia/shared';
import { apiPatch } from '../lib/api';
import { LeadStageSelect } from './lead-stage-select';

export type KanbanLead = {
  id: string;
  name: string | null;
  phoneE164: string;
  stage: string;
  temperature: string;
  source: string | null;
  brokerName: string | null;
  handoverToHuman: boolean;
};

type Stage = { value: string; label: string };

const TEMP_BADGE: Record<string, string> = {
  HOT: 'bg-red-100 text-red-700',
  WARM: 'bg-amber-100 text-amber-700',
  COLD: 'bg-sky-100 text-sky-700',
};

/**
 * Kanban do funil com arrastar-e-soltar (§10.1). Cada coluna é um estágio; soltar
 * um card noutra coluna muda o estágio via PATCH /api/leads/:id/stage, com update
 * otimista e reversão em caso de erro. O `<select>` no card permanece como
 * alternativa acessível (teclado/mobile).
 */
export function LeadKanbanBoard({
  initialLeads,
  stages,
}: {
  initialLeads: KanbanLead[];
  stages: Stage[];
}) {
  const router = useRouter();
  const [leads, setLeads] = useState<KanbanLead[]>(initialLeads);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Re-sincroniza com o servidor após um router.refresh() (ex.: mudança pelo
  // <select> do card, filtro, ou confirmação do próprio drag). useState só usa o
  // valor inicial uma vez, então sem isto o board ficaria congelado.
  useEffect(() => {
    setLeads(initialLeads);
  }, [initialLeads]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const byStage = (value: string) => leads.filter((l) => l.stage === value);
  const activeLead = leads.find((l) => l.id === activeId) ?? null;

  async function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;
    const leadId = String(active.id);
    const newStage = String(over.id);
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.stage === newStage) return;

    const prevStage = lead.stage;
    setError(null);
    setLeads((ls) => ls.map((l) => (l.id === leadId ? { ...l, stage: newStage } : l)));
    try {
      await apiPatch(`/api/leads/${leadId}/stage`, { stage: newStage });
      router.refresh();
    } catch {
      setLeads((ls) => ls.map((l) => (l.id === leadId ? { ...l, stage: prevStage } : l)));
      setError('Não foi possível mover o lead. Tente novamente.');
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="flex h-full flex-col">
        {error && (
          <p className="mb-3 shrink-0 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}
        <div className="flex min-h-0 flex-1 gap-4 overflow-x-auto pb-2">
          {stages.map((stage) => (
            <Column key={stage.value} stage={stage} leads={byStage(stage.value)} />
          ))}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {activeLead ? <div className="w-64"><CardBody lead={activeLead} dragging /></div> : null}
      </DragOverlay>
    </DndContext>
  );
}

function Column({ stage, leads }: { stage: Stage; leads: KanbanLead[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.value });
  return (
    <div className="flex h-full w-72 shrink-0 flex-col">
      <div className="flex shrink-0 items-center justify-between px-2 pb-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{stage.label}</h2>
        <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-xs font-medium text-slate-600">
          {leads.length}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={`flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto rounded-2xl p-2 transition-colors ${
          isOver ? 'bg-brand/10 ring-2 ring-brand/40' : 'bg-slate-100/70'
        }`}
      >
        {leads.length === 0 && (
          <p className="px-2 py-6 text-center text-xs text-slate-400">Sem leads</p>
        )}
        {leads.map((lead) => (
          <DraggableCard key={lead.id} lead={lead} />
        ))}
      </div>
    </div>
  );
}

function DraggableCard({ lead }: { lead: KanbanLead }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: lead.id });
  return (
    <div ref={setNodeRef} style={{ opacity: isDragging ? 0.4 : 1 }}>
      <CardBody lead={lead} dragHandle={{ listeners, attributes }} />
    </div>
  );
}

type DragHandleProps = {
  listeners: ReturnType<typeof useDraggable>['listeners'];
  attributes: ReturnType<typeof useDraggable>['attributes'];
};

function CardBody({
  lead,
  dragging,
  dragHandle,
}: {
  lead: KanbanLead;
  dragging?: boolean;
  dragHandle?: DragHandleProps;
}) {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white p-3 shadow-sm ${
        dragging ? 'rotate-2 shadow-lg' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/app/leads/${lead.id}`}
          className="font-medium text-slate-900 hover:text-brand hover:underline"
        >
          {lead.name || lead.phoneE164}
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
              TEMP_BADGE[lead.temperature] ?? 'bg-slate-100 text-slate-600'
            }`}
          >
            {LEAD_TEMPERATURE_LABEL[lead.temperature as keyof typeof LEAD_TEMPERATURE_LABEL] ??
              lead.temperature}
          </span>
          {dragHandle && (
            <button
              type="button"
              aria-label="Arrastar para mover de estágio"
              className="cursor-grab touch-none rounded p-0.5 text-slate-300 hover:text-slate-500 active:cursor-grabbing"
              {...dragHandle.listeners}
              {...dragHandle.attributes}
            >
              <GripIcon />
            </button>
          )}
        </div>
      </div>
      {lead.name && <p className="text-xs text-slate-400">{lead.phoneE164}</p>}
      {lead.handoverToHuman && (
        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
          👤 Aguardando corretor
        </span>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-slate-400">
        {lead.source && <span>via {lead.source}</span>}
        {lead.brokerName && <span>· {lead.brokerName}</span>}
      </div>
      {!dragging && (
        <div className="mt-2">
          <LeadStageSelect leadId={lead.id} stage={lead.stage} />
        </div>
      )}
    </div>
  );
}

function GripIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="4" r="1.3" />
      <circle cx="11" cy="4" r="1.3" />
      <circle cx="5" cy="8" r="1.3" />
      <circle cx="11" cy="8" r="1.3" />
      <circle cx="5" cy="12" r="1.3" />
      <circle cx="11" cy="12" r="1.3" />
    </svg>
  );
}
