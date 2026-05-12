import { cn } from "@/lib/utils";

const colorMap = {
  blue: {
    bg: "bg-blue-50",
    iconBg: "bg-blue-100",
    iconColor: "text-blue-600",
    textColor: "text-blue-900",
  },
  green: {
    bg: "bg-green-50",
    iconBg: "bg-green-100",
    iconColor: "text-green-600",
    textColor: "text-green-900",
  },
  orange: {
    bg: "bg-orange-50",
    iconBg: "bg-orange-100",
    iconColor: "text-orange-600",
    textColor: "text-orange-900",
  },
  indigo: {
    bg: "bg-indigo-50",
    iconBg: "bg-indigo-100",
    iconColor: "text-indigo-600",
    textColor: "text-indigo-900",
  },
};

export function StatsCard({
  title,
  value,
  icon,
  color = "blue",
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color?: keyof typeof colorMap;
}) {
  const colors = colorMap[color];

  return (
    <div
      className={cn(
        "rounded-xl p-5 border border-gray-100",
        colors.bg
      )}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <p className={cn("text-3xl font-bold", colors.textColor)}>{value}</p>
        </div>
        <div
          className={cn(
            "w-12 h-12 rounded-lg flex items-center justify-center",
            colors.iconBg,
            colors.iconColor
          )}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
