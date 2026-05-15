'use client';

import { useEffect, useState } from 'react';
import { Search, RefreshCw, Tag, Users } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';

interface TagCount {
  tag: string;
  count: number;
}

export default function TagsPage() {
  const [tags, setTags] = useState<TagCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const loadTags = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/readers');
      const data = await res.json();
      if (data.success) {
        const allTags: string[] = [];
        data.data.readers.forEach((reader: any) => {
          if (reader.tags) {
            allTags.push(...reader.tags);
          }
        });
        const tagCounts = allTags.reduce((acc, tag) => {
          acc[tag] = (acc[tag] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        const tagArray = Object.entries(tagCounts).map(([tag, count]) => ({ tag, count }));
        tagArray.sort((a, b) => b.count - a.count);
        setTags(tagArray);
      } else {
        setError(data.error);
      }
    } catch (e) {
      setError('加载标签失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTags();
  }, []);

  const filteredTags = tags.filter((t) =>
    t.tag.toLowerCase().includes(search.toLowerCase())
  );

  if (error && tags.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ErrorState title="加载失败" description={error} retry={loadTags} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">读者标签</h1>
        <p className="text-gray-500">查看和管理所有读者标签，进行读者分群运营</p>
      </div>

      <div className="card mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="搜索标签..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : filteredTags.length === 0 ? (
        <EmptyState
          title="暂无标签"
          description="还没有创建任何读者标签，去读者管理页面添加标签吧"
          icon={Tag}
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredTags.map(({ tag, count }) => (
            <div key={tag} className="card hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <Tag className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">{tag}</h3>
                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    <Users className="w-3 h-3" />
                    {count} 位读者
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
