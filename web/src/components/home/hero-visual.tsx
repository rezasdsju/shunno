"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import {
  BookOpenIcon,
  CheckIcon,
  GraduationCapIcon,
  ListChecksIcon,
  TrendingUpIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./hero-visual.module.css";

export function HeroVisual() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: ((event.clientX - rect.left) / rect.width - 0.5) * 2,
      y: ((event.clientY - rect.top) / rect.height - 0.5) * 2,
    };

    if (frameRef.current !== null) {
      return;
    }

    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      const viewport = viewportRef.current;

      if (!viewport) {
        return;
      }

      viewport.style.setProperty(
        "--pointer-rx",
        `${(-pointerRef.current.y * 5).toFixed(2)}deg`,
      );
      viewport.style.setProperty(
        "--pointer-ry",
        `${(pointerRef.current.x * 8).toFixed(2)}deg`,
      );
    });
  };

  const handlePointerLeave = () => {
    const viewport = viewportRef.current;

    if (!viewport) {
      return;
    }

    viewport.style.setProperty("--pointer-rx", "0deg");
    viewport.style.setProperty("--pointer-ry", "0deg");
  };

  return (
    <div
      ref={viewportRef}
      aria-hidden="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={styles.viewport}
    >
      <div className={styles.aura} />

      <div className={styles.stage}>
        <div className={styles.ringOne} />
        <div className={styles.ringTwo} />

        <div className={cn(styles.floating, styles.bookWrap)}>
          <div className={cn(styles.float, styles.bookFloat)}>
            <div className={styles.book}>
              <div className={styles.bookCover} />
              <div className={cn(styles.page, styles.pageLeft)}>
                <div className={styles.pageContent}>
                  <span className={cn(styles.line, styles.lineStrong)} />
                  <span className={styles.line} />
                  <span className={cn(styles.line, styles.lineMedium)} />
                  <span className={styles.line} />
                  <span className={cn(styles.line, styles.lineShort)} />
                </div>
              </div>
              <div className={cn(styles.page, styles.pageRight)}>
                <div className={styles.pageContent}>
                  <span className={cn(styles.line, styles.lineMedium)} />
                  <span className={styles.line} />
                  <span className={cn(styles.line, styles.lineShort)} />
                  <span className={styles.line} />
                  <span className={cn(styles.line, styles.lineMedium)} />
                </div>
              </div>
              <span className={styles.spine} />
              <span className={styles.bookmark} />
            </div>
          </div>
        </div>

        <div className={cn(styles.floating, styles.questionWrap)}>
          <div className={cn(styles.float, styles.questionFloat)}>
            <div className={cn(styles.card, styles.questionCard)}>
              <div className={styles.cardTop}>
                <span className={styles.cardIcon}>
                  <ListChecksIcon className={styles.iconSm} />
                </span>
                <span className={styles.dots}>
                  <span />
                  <span />
                  <span />
                </span>
              </div>
              <div className={styles.options}>
                <div className={styles.option}>
                  <span className={styles.optionBadge}>A</span>
                  <span className={styles.optionLine} />
                </div>
                <div className={cn(styles.option, styles.optionCorrect)}>
                  <span className={styles.optionBadge}>B</span>
                  <span className={styles.optionLine} />
                  <CheckIcon className={styles.iconXs} />
                </div>
                <div className={styles.option}>
                  <span className={styles.optionBadge}>C</span>
                  <span className={styles.optionLine} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={cn(styles.floating, styles.scoreWrap)}>
          <div className={cn(styles.float, styles.scoreFloat)}>
            <div className={cn(styles.card, styles.scoreCard)}>
              <div className={styles.scoreRing}>
                <span className={styles.scoreValue}>A+</span>
              </div>
              <div className={styles.scoreMeta}>
                <TrendingUpIcon className={styles.iconXs} />
                <span className={styles.bars}>
                  <span />
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className={cn(styles.floating, styles.resourceWrap)}>
          <div className={cn(styles.float, styles.resourceFloat)}>
            <div className={cn(styles.card, styles.resourceCard)}>
              <span className={styles.resourceIcon}>
                <BookOpenIcon className={styles.resourceIconSvg} />
              </span>
              <div className={styles.resourceBody}>
                <div className={styles.resourceTitle}>
                  <span className={styles.resourceLine} />
                  <span className={styles.resourceBadge}>
                    <CheckIcon className={styles.iconTiny} />
                  </span>
                </div>
                <span className={styles.progressTrack}>
                  <span className={styles.progressFill} />
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className={cn(styles.floating, styles.capWrap)}>
          <div className={cn(styles.float, styles.capFloat)}>
            <div className={styles.capCard}>
              <GraduationCapIcon className={styles.capIcon} />
              <span className={styles.capSpark} />
            </div>
          </div>
        </div>

        <span className={cn(styles.spark, styles.sparkOne)} />
        <span className={cn(styles.spark, styles.sparkTwo)} />
        <span className={cn(styles.spark, styles.sparkThree)} />
      </div>
    </div>
  );
}
