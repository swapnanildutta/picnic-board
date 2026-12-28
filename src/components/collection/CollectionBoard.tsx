import { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { X } from 'lucide-react';
import {
  CollectionStatus,
  Participant,
  PicnicEdition,
  STATUS_FLOW,
  StatusMeta,
} from '../../types/picnic';
import { formatINR, resolveFoodPreference } from '../../utils/calculations';
import { MealLogoButton, VegToggleButton } from '../common/VegSymbol';

interface CollectionBoardProps {
  edition: PicnicEdition;
  participants: Participant[];
  canEdit: boolean;
  onStatusChange: (participantId: string, status: CollectionStatus) => void;
  onToggleVeg: (participantId: string) => void;
  onOpenParticipant: (participantId: string) => void;
  onRequestDeleteParticipant: (participant: Participant) => void;
}

interface CardProps {
  participant: Participant;
  perHeadFee: number;
  canEdit: boolean;
  draggableEnabled: boolean;
  onStatusChange: (participantId: string, status: CollectionStatus) => void;
  onToggleVeg: (participantId: string) => void;
  onOpen: () => void;
  onDelete: () => void;
}

function ParticipantCard({
  participant,
  perHeadFee,
  canEdit,
  draggableEnabled,
  onStatusChange,
  onToggleVeg,
  onOpen,
  onDelete,
}: CardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: participant.id,
    disabled: !draggableEnabled || !canEdit,
  });

  const style = transform
    ? {
        transform: CSS.Translate.toString(transform),
      }
    : undefined;

  const expected = participant.headcount * perHeadFee;
  const isPartial =
    participant.status !== 'paid' &&
    participant.paidAmount > 0 &&
    participant.paidAmount < expected;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(draggableEnabled && canEdit ? { ...attributes, ...listeners } : {})}
      onClick={onOpen}
      className={`bg-white border border-[#DFE1E6] hover:border-[#0052CC] rounded p-3 space-y-2 shadow-xs cursor-pointer transition-colors ${
        isDragging ? 'opacity-60 ring-2 ring-[#0052CC]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="font-medium text-xs text-[#172B4D] leading-snug flex items-center gap-1.5 flex-wrap">
          <MealLogoButton
            preference={resolveFoodPreference(participant)}
            disabled={!canEdit}
            onToggle={() => onToggleVeg(participant.id)}
          />
          <span>{participant.name}</span>
        </div>
        <div
          className="flex items-center gap-1 shrink-0"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {participant.headcount > 1 && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-blue-50 text-[#0052CC] border border-blue-200">
              {participant.headcount} seats
            </span>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={onDelete}
              title="Delete person"
              className="text-xs p-1 rounded text-[#5E6C84] hover:text-rose-600 hover:bg-[#EBECF0] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {participant.notes && (
        <div className="text-xs text-[#5E6C84] line-clamp-2">
          {participant.notes}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#EBECF0]">
        <span className="text-xs text-[#5E6C84]">
          {participant.headcount} seat{participant.headcount > 1 ? 's' : ''}
          {participant.paymentMethod ? ` • ${participant.paymentMethod}` : ''}
        </span>
        <span
          className={`text-xs font-semibold tabular-nums ${
            participant.status === 'paid'
              ? 'text-emerald-700'
              : isPartial
                ? 'text-amber-700'
                : 'text-[#5E6C84]'
          }`}
        >
          {participant.status === 'cancelled'
            ? 'Cancelled'
            : participant.status === 'paid'
              ? formatINR(participant.paidAmount)
              : isPartial
                ? `${formatINR(participant.paidAmount)} / ${formatINR(expected)}`
                : formatINR(expected)}
        </span>
      </div>

      <div
        className="flex items-center gap-1.5"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <select
          disabled={!canEdit}
          value={participant.status}
          onChange={(e) =>
            onStatusChange(participant.id, e.target.value as CollectionStatus)
          }
          className="flex-1 min-w-0 text-xs bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2 py-2 md:py-1 text-[#172B4D] disabled:opacity-60"
        >
          {STATUS_FLOW.map((s) => (
            <option key={s.id} value={s.id}>
              Move → {s.label}
            </option>
          ))}
        </select>
        <VegToggleButton
          compact
          preference={resolveFoodPreference(participant)}
          disabled={!canEdit}
          onToggle={() => onToggleVeg(participant.id)}
        />
      </div>
    </div>
  );
}

function DroppableColumn({
  meta,
  items,
  perHeadFee,
  canEdit,
  draggableEnabled,
  onStatusChange,
  onToggleVeg,
  onOpenParticipant,
  onRequestDeleteParticipant,
}: {
  meta: StatusMeta;
  items: Participant[];
  perHeadFee: number;
  canEdit: boolean;
  draggableEnabled: boolean;
  onStatusChange: (participantId: string, status: CollectionStatus) => void;
  onToggleVeg: (participantId: string) => void;
  onOpenParticipant: (participantId: string) => void;
  onRequestDeleteParticipant: (participant: Participant) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: meta.id });

  const colHeadcount = items.reduce((s, p) => s + p.headcount, 0);
  const colSum = items.reduce(
    (s, p) => s + (meta.id === 'paid' ? p.paidAmount : p.headcount * perHeadFee),
    0
  );

  return (
    <div
      ref={setNodeRef}
      className={`bg-[#F4F5F7] border rounded-lg p-2.5 space-y-2.5 min-h-[320px] transition-colors ${
        isOver ? 'border-[#0052CC] bg-blue-50/40' : 'border-[#DFE1E6]'
      }`}
    >
      <div className="flex items-center justify-between gap-1 px-1 pb-1.5 border-b border-[#DFE1E6]">
        <div className="flex items-center gap-1.5">
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded border ${meta.badgeClass}`}
          >
            {meta.label}
          </span>
          <span className="text-xs text-[#5E6C84] tabular-nums font-medium">
            {colHeadcount} seats
          </span>
        </div>
        <span className="text-xs font-mono text-[#5E6C84] tabular-nums">
          {meta.id === 'cancelled' ? '—' : formatINR(colSum)}
        </span>
      </div>

      <div className="space-y-2">
        {items.length === 0 && (
          <div className="text-xs text-[#5E6C84] text-center py-8 border border-dashed border-[#DFE1E6] rounded">
            No people in {meta.label}
          </div>
        )}
        {items.map((p) => (
          <ParticipantCard
            key={p.id}
            participant={p}
            perHeadFee={perHeadFee}
            canEdit={canEdit}
            draggableEnabled={draggableEnabled}
            onStatusChange={onStatusChange}
            onToggleVeg={onToggleVeg}
            onOpen={() => onOpenParticipant(p.id)}
            onDelete={() => onRequestDeleteParticipant(p)}
          />
        ))}
      </div>
    </div>
  );
}

export function CollectionBoard({
  edition,
  participants,
  canEdit,
  onStatusChange,
  onToggleVeg,
  onOpenParticipant,
  onRequestDeleteParticipant,
}: CollectionBoardProps) {
  const [mobileStage, setMobileStage] = useState<CollectionStatus>('informed');

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const pid = String(active.id);
    const nextStatus = String(over.id) as CollectionStatus;
    if (STATUS_FLOW.some((s) => s.id === nextStatus)) {
      onStatusChange(pid, nextStatus);
    }
  };

  return (
    <div className="space-y-3">
      {/* Mobile Segmented Stage Switcher */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden">
        {STATUS_FLOW.map((col) => {
          const count = participants.filter((p) => p.status === col.id).length;
          const active = col.id === mobileStage;
          return (
            <button
              key={col.id}
              type="button"
              onClick={() => setMobileStage(col.id)}
              className={`shrink-0 text-xs px-3 py-1.5 rounded-full border cursor-pointer flex items-center gap-1.5 ${
                active
                  ? `${col.badgeClass} font-semibold`
                  : 'bg-white border-[#DFE1E6] text-[#5E6C84]'
              }`}
            >
              <span>{col.label}</span>
              <span className="tabular-nums opacity-80">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Mobile Focused Single Column */}
      <div className="lg:hidden">
        {STATUS_FLOW.filter((c) => c.id === mobileStage).map((col) => (
          <DroppableColumn
            key={col.id}
            meta={col}
            items={participants.filter((p) => p.status === col.id)}
            perHeadFee={edition.perHeadFee}
            canEdit={canEdit}
            draggableEnabled={false}
            onStatusChange={onStatusChange}
            onToggleVeg={onToggleVeg}
            onOpenParticipant={onOpenParticipant}
            onRequestDeleteParticipant={onRequestDeleteParticipant}
          />
        ))}
      </div>

      {/* Desktop 5-Column Jira Kanban with Drag-and-Drop */}
      <div className="hidden lg:block">
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="grid grid-cols-5 gap-3 items-start">
            {STATUS_FLOW.map((col) => (
              <DroppableColumn
                key={col.id}
                meta={col}
                items={participants.filter((p) => p.status === col.id)}
                perHeadFee={edition.perHeadFee}
                canEdit={canEdit}
                draggableEnabled={true}
                onStatusChange={onStatusChange}
                onToggleVeg={onToggleVeg}
                onOpenParticipant={onOpenParticipant}
                onRequestDeleteParticipant={onRequestDeleteParticipant}
              />
            ))}
          </div>
        </DndContext>
      </div>
    </div>
  );
}
