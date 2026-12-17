"use client";

import React, { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";

interface WordRevealProps {
  id?: string;
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "h4" | "span" | "div";
  delay?: number;
  stagger?: number;
  /** Render immediately at full opacity for above-the-fold LCP headings */
  immediate?: boolean;
}

export default function WordReveal({
  id,
  text,
  className = "",
  as: Tag = "h2",
  delay = 0,
  stagger = 0.025,
  immediate = false,
}: WordRevealProps) {
  const prefersReducedMotion = useReducedMotion();

  const words = useMemo(
    () => text.trim().split(/\s+/).filter(Boolean),
    [text]
  );

  // Above-the-fold headings and reduced-motion users render immediately without opacity delay
  if (immediate || prefersReducedMotion) {
    return (
      <Tag id={id} className={className}>
        {text}
      </Tag>
    );
  }

  return (
    <Tag id={id} aria-label={text} className={className}>
      {words.map((word, idx) => (
        <React.Fragment key={`${word}-${idx}`}>
          <span
            aria-hidden="true"
            className="inline-block overflow-hidden align-bottom pb-[0.12em] -mb-[0.12em] mr-[0.08em] last:mr-0"
          >
            <motion.span
              initial={{ y: "100%", opacity: 0 }}
              whileInView={{ y: "0%", opacity: 1 }}
              viewport={{ once: true, amount: "some" }}
              transition={{
                duration: 0.32,
                delay: delay + idx * stagger,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="inline-block will-change-transform"
            >
              {word}
            </motion.span>
          </span>
          {idx < words.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </Tag>
  );
}
