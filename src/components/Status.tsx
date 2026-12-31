import { STATUS_HEX, STATUS_LABELS, type ProjectStatus } from "@/types/project";

export default function Status({ status }: { status: ProjectStatus }) {
  return (
    <span
      className="inline-flex items-center gap-2 whitespace-nowrap font-mono text-xs font-bold"
      style={{ color: STATUS_HEX[status] }}
    >
      <span className="h-2 w-2 bg-current" aria-hidden />
      {STATUS_LABELS[status]}
    </span>
  );
}
