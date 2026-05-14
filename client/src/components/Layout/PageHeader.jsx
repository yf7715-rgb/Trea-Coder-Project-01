export default function PageHeader({ title, description, action, className = '' }) {
  return (
    <div className={`mb-8 flex items-start justify-between ${className}`}>
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-stone-500">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
