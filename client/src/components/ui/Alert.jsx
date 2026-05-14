import { AlertCircle, CheckCircle, Info, XCircle } from 'lucide-react';

const variants = {
  success: {
    bg: 'bg-green-50',
    border: 'border-green-200',
    text: 'text-green-800',
    icon: CheckCircle,
    iconColor: 'text-green-500',
  },
  error: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-800',
    icon: XCircle,
    iconColor: 'text-red-500',
  },
  warning: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-800',
    icon: AlertCircle,
    iconColor: 'text-amber-500',
  },
  info: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-800',
    icon: Info,
    iconColor: 'text-blue-500',
  },
};

export default function Alert({ children, variant = 'info', className = '' }) {
  const { bg, border, text, icon: Icon, iconColor } = variants[variant];

  return (
    <div className={`flex items-start gap-3 p-4 rounded-lg border ${bg} ${border} ${className}`}>
      <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${iconColor}`} />
      <div className={`text-sm ${text}`}>{children}</div>
    </div>
  );
}
