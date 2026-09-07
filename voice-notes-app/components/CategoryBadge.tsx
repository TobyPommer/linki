import { CATEGORY_LABELS, type Category } from "@/lib/types";

const COLORS: Record<Category, string> = {
  help: "bg-blue-500/20 text-blue-300 border-blue-500/40",
  vent: "bg-purple-500/20 text-purple-300 border-purple-500/40",
  problem: "bg-amber-500/20 text-amber-300 border-amber-500/40",
};

export default function CategoryBadge({ category }: { category: Category }) {
  return (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-xs ${COLORS[category]}`}
    >
      {CATEGORY_LABELS[category]}
    </span>
  );
}
