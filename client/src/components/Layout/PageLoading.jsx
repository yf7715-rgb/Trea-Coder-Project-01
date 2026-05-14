import Spinner from '../ui/Spinner';

export default function PageLoading({ text = '加载中...' }) {
  return (
    <div className="min-h-[400px] flex flex-col items-center justify-center">
      <Spinner size="lg" />
      <p className="mt-4 text-stone-500">{text}</p>
    </div>
  );
}
