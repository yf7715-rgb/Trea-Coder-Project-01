import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { ArrowLeft } from 'lucide-react';
import Layout from '../components/Layout/Layout';
import PageLoading from '../components/Layout/PageLoading';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Textarea from '../components/ui/Textarea';
import Alert from '../components/ui/Alert';
import { eventApi } from '../lib/api';
import { EVENT_TYPES } from '../lib/constants';

export default function EventForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    type: '读书会',
    description: '',
    start_time: '',
    end_time: '',
    location: '',
    capacity: 20,
    waitlist_capacity: 5,
    description_full: '',
    organizer_name: '',
    tags: '',
    is_book_related: true,
  });

  useEffect(() => {
    if (isEdit) {
      loadEvent();
    }
  }, [id]);

  const loadEvent = async () => {
    try {
      const result = await eventApi.get(id);
      const e = result.data;
      setForm({
        title: e.title,
        type: e.type,
        description: e.description || '',
        start_time: dayjs(e.start_time).format('YYYY-MM-DDTHH:mm'),
        end_time: dayjs(e.end_time).format('YYYY-MM-DDTHH:mm'),
        location: e.location,
        capacity: e.capacity,
        waitlist_capacity: e.waitlist_capacity || 0,
        description_full: e.description_full || '',
        organizer_name: e.organizer_name || '',
        tags: e.tags ? JSON.parse(e.tags).join(', ') : '',
        is_book_related: !!e.is_book_related,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const validate = () => {
    if (!form.title.trim()) return '请填写活动标题';
    if (!form.type) return '请选择活动类型';
    if (!form.start_time) return '请选择开始时间';
    if (!form.end_time) return '请选择结束时间';
    if (!form.location.trim()) return '请填写活动地点';
    if (!form.capacity || form.capacity < 1) return '容量必须大于0';
    if (new Date(form.start_time) >= new Date(form.end_time)) {
      return '结束时间必须晚于开始时间';
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const data = {
        ...form,
        tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      };

      if (isEdit) {
        await eventApi.update(id, data);
      } else {
        await eventApi.create(data);
      }

      navigate('/events');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <PageLoading />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6">
        <button
          onClick={() => navigate('/events')}
          className="flex items-center gap-2 text-stone-600 hover:text-stone-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          返回活动列表
        </button>
      </div>

      <h1 className="text-2xl font-bold text-stone-900 mb-6">
        {isEdit ? '编辑活动' : '新建活动'}
      </h1>

      {error && <Alert variant="error" className="mb-6">{error}</Alert>}

      <Card>
        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="活动标题"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="输入活动标题"
              required
            />

            <Select
              label="活动类型"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              options={EVENT_TYPES}
              required
            />

            <Input
              label="开始时间"
              type="datetime-local"
              value={form.start_time}
              onChange={(e) => setForm({ ...form, start_time: e.target.value })}
              required
            />

            <Input
              label="结束时间"
              type="datetime-local"
              value={form.end_time}
              onChange={(e) => setForm({ ...form, end_time: e.target.value })}
              required
            />

            <Input
              label="活动地点"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="例如：二楼阅读区"
              required
            />

            <Input
              label="组织者"
              value={form.organizer_name}
              onChange={(e) => setForm({ ...form, organizer_name: e.target.value })}
              placeholder="可选"
            />

            <Input
              label="报名容量"
              type="number"
              min="1"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: parseInt(e.target.value) || 0 })}
              required
            />

            <Input
              label="候补名额"
              type="number"
              min="0"
              value={form.waitlist_capacity}
              onChange={(e) => setForm({ ...form, waitlist_capacity: parseInt(e.target.value) || 0 })}
              helperText="0表示不接受候补"
            />

            <Input
              label="活动标签"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="多个标签用逗号分隔，如：文学, 经典"
            />

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="is_book_related"
                checked={form.is_book_related}
                onChange={(e) => setForm({ ...form, is_book_related: e.target.checked })}
                className="w-4 h-4"
              />
              <label htmlFor="is_book_related" className="text-sm text-stone-700">
                与书籍相关
              </label>
            </div>

            <div className="md:col-span-2">
              <Textarea
                label="活动简介"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                placeholder="简短描述，将在列表中显示"
              />
            </div>

            <div className="md:col-span-2">
              <Textarea
                label="活动详情"
                value={form.description_full}
                onChange={(e) => setForm({ ...form, description_full: e.target.value })}
                rows={6}
                placeholder="详细的活动说明、嘉宾介绍等"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-stone-100">
            <Button type="button" variant="secondary" onClick={() => navigate('/events')}>
              取消
            </Button>
            <Button type="submit" loading={submitting}>
              {isEdit ? '保存修改' : '创建活动'}
            </Button>
          </div>
        </form>
      </Card>
    </Layout>
  );
}
