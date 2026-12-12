import { STATUS_HEX, STATUS_LABELS, type ProjectStatus } from "@/types/project";

type Props = {
  status: ProjectStatus;
};

export default function StatusBadge({ status }: Props) {
  return (
    <span
      className="inline-flex shrink-0 items-center px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#0b0c17]"
      style={{ backgroundColor: STATUS_HEX[status] }}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
