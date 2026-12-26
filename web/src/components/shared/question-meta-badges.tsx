import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type QuestionMetaBadgesProps = {
  subjectName: string;
  chapterName?: string | null;
  examSources?: readonly string[];
  marksLabel: string;
  className?: string;
};

/**
 * Renders question metadata badges in the canonical order:
 * Subject (gray) -> Chapter (gray) -> Exam Source(s) (green) -> Marks (gray).
 * Keeps badges on one line where space permits and wraps cleanly on smaller screens.
 */
export function QuestionMetaBadges({
  subjectName,
  chapterName,
  examSources = [],
  marksLabel,
  className,
}: QuestionMetaBadgesProps) {
  const validSources = examSources
    .map((source) => source.trim())
    .filter(Boolean);

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <Badge variant="muted" className="px-2.5 py-0.5 font-medium">
        {subjectName}
      </Badge>
      {chapterName ? (
        <Badge variant="muted" className="px-2.5 py-0.5 font-medium">
          {chapterName}
        </Badge>
      ) : null}
      {validSources.map((source, index) => (
        <Badge
          key={`${source}-${index}`}
          variant="success"
          className="px-2.5 py-0.5 font-medium"
        >
          {source}
        </Badge>
      ))}
      <Badge variant="muted" className="px-2.5 py-0.5 font-medium">
        {marksLabel}
      </Badge>
    </div>
  );
}
