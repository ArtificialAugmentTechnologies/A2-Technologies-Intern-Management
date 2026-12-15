import { ArrowLeft } from "lucide-react";

// The one "Back to ..." button used on every page (brand navy).
const BackButton = ({
  label,
  onClick,
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/20 bg-[#1B1934] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#FF5F2E] disabled:opacity-50"
  >
    <ArrowLeft size={17} />
    {label}
  </button>
);

export default BackButton;
