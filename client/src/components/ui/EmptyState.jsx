import { Calendar, Users, BookOpen, FileText, ShoppingCart } from 'lucide-react';

const icons = {
  events: Calendar,
  members: Users,
  books: BookOpen,
  purchases: ShoppingCart,
  default: FileText,
};

export default function EmptyState({ type = 'default', title, description, action }) {
  const Icon = icons[type] || icons.default;

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-16 h-16 rounded-full bg-stone-100 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-stone-400" />
      </div>
      <h3 className="text-lg font-medium text-stone-900 mb-2">
        {title || '暂无数据'}
      </h3>
      {description && (
        <p className="text-sm text-stone-500 max-w-sm mb-4">{description}</p>
      )}
      {action}
    </div>
  );
}
