"use client";

import * as React from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { FiChevronDown } from "react-icons/fi";

const Accordion = AccordionPrimitive.Root;

const AccordionItem = React.forwardRef(function AccordionItem({ className = "", ...props }, ref) {
  return (
    <AccordionPrimitive.Item
      ref={ref}
      className={`rounded-2xl border border-white/10 bg-white/5 ${className}`}
      {...props}
    />
  );
});

const AccordionTrigger = React.forwardRef(function AccordionTrigger(
  { className = "", children, ...props },
  ref
) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        ref={ref}
        className={`group flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-bold text-white ${className}`}
        {...props}
      >
        {children}
        <FiChevronDown className="h-4 w-4 shrink-0 text-white/55 transition-transform duration-200 group-data-[state=open]:rotate-180" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
});

const AccordionContent = React.forwardRef(function AccordionContent(
  { className = "", children, ...props },
  ref
) {
  return (
    <AccordionPrimitive.Content
      ref={ref}
      className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
      {...props}
    >
      <div className={`px-4 pb-4 ${className}`}>{children}</div>
    </AccordionPrimitive.Content>
  );
});

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
