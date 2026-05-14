export default function Card({ children, className = '', hover = false }) {
  return (
    <div className={`bg-white rounded-xl shadow-sm border border-stone-200 ${hover ? 'card-hover' : ''} ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={`px-6 py-4 border-b border-stone-100 ${className}`}>{children}</div>;
}

export function CardBody({ children, className = '' }) {
  return <div className={`px-6 py-4 ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return <div className={`px-6 py-4 border-t border-stone-100 bg-stone-50 rounded-b-xl ${className}`}>{children}</div>;
}
