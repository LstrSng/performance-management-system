"use client";

import type { ReactNode } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type Modifier,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVerticalIcon } from "lucide-react";

import { canDrop, cardName, type DropTarget } from "@/features/review-templates/services/behavioral-card-sort";
import type { BuilderTarget, Section } from "@/features/review-templates/services/behavioral-template-state";

const targetOf = (data: unknown) => data as DropTarget;

/** The nearest card of the same kind as the dragged one: no other card takes it or makes room. */
const sameKind: CollisionDetection = (args) =>
  closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter((container) =>
      canDrop(targetOf(args.active.data.current), targetOf(container.data.current)),
    ),
  });

/** Cards move up and down only. */
const vertical: Modifier = ({ transform }) => ({ ...transform, x: 0 });

interface BehavioralSortableProps {
  sections: Section[];
  /** A card was dropped on another card of its kind. */
  onMove: (from: BuilderTarget, to: BuilderTarget) => void;
  children: ReactNode;
}

/** The sections of a builder as cards that can be dragged, with a pointer or with a keyboard. */
export function BehavioralSortable({ sections, onMove, children }: BehavioralSortableProps) {
  const sensors = useSensors(
    // A few pixels first, so a click on the grip is not a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const name = (data: unknown) => cardName(sections, targetOf(data));

  return (
    <DndContext
      // A fixed id: the server and the browser must write the same one.
      id="behavioral-builder"
      sensors={sensors}
      collisionDetection={sameKind}
      modifiers={[vertical]}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) => `Picked up ${name(active.data.current)}.`,
          onDragOver: ({ over }) => (over ? `Over ${name(over.data.current)}.` : undefined),
          onDragEnd: ({ over }) => (over ? `Dropped on ${name(over.data.current)}.` : "Dropped where it was."),
          onDragCancel: ({ active }) => `Moving ${name(active.data.current)} is cancelled.`,
        },
      }}
      onDragEnd={({ active, over }) => {
        if (over) onMove(targetOf(active.data.current), targetOf(over.data.current));
      }}
    >
      <SortableContext items={sections.map((section) => section.id)} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

/**
 * One card that can be dragged: what its box takes, and the grip that starts the drag. Only the
 * grip does, so a pointer on a text box still selects text.
 */
export function useSortableCard(card: BuilderTarget, label: string) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging, isOver, active } = useSortable({
    id: card.questionId ?? card.sectionId,
    data: card,
  });
  // A card from another section does not make room here: a ring shows where it lands.
  const isLandingPlace = isOver && Boolean(card.questionId) && targetOf(active?.data.current).sectionId !== card.sectionId;

  return {
    box: {
      ref: setNodeRef,
      // Translate, not the whole transform: cards differ in height and must not stretch.
      style: { transform: CSS.Translate.toString(transform), transition },
    },
    boxClass: `motion-reduce:transition-none! ${isDragging ? "relative z-10 opacity-90 shadow-pms-float" : ""} ${isLandingPlace ? "rounded-pms-card ring-2 ring-ring" : ""}`,
    grip: (
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={label}
        data-grip={card.questionId ? "question" : "section"}
        className="grid h-pms-touch w-6 shrink-0 cursor-grab touch-none place-items-center rounded-pms-control text-muted-foreground active:cursor-grabbing"
      >
        <GripVerticalIcon aria-hidden="true" className="size-4" />
      </button>
    ),
  };
}

/** The place for a question in a section that has none. */
export function QuestionSlot({ sectionId }: { sectionId: string }) {
  const { setNodeRef, isOver } = useDroppable({ id: `slot:${sectionId}`, data: { sectionId, isSlot: true } });
  return (
    <p
      ref={setNodeRef}
      className={`rounded-pms-card border border-dashed border-border p-4 text-center text-pms-label text-muted-foreground ${isOver ? "ring-2 ring-ring" : ""}`}
    >
      Drag a question here, or choose one from the menu.
    </p>
  );
}
