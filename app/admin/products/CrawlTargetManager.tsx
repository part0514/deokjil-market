"use client";

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

type SavedTarget = {
  id: number;
  name: string;
  platform: string;
  url: string;
  visible: boolean;
};

type CrawlTargetManagerProps = {
  targets: SavedTarget[];
};

const emptyTarget: SavedTarget = {
  id: 0,
  name: '',
  platform: 'auto',
  url: '',
  visible: false,
};

export default function CrawlTargetManager({ targets }: CrawlTargetManagerProps) {
  const router = useRouter();
  const [formTarget, setFormTarget] = useState<SavedTarget>(emptyTarget);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const isEditing = formTarget.id > 0;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage(null);

    try {
      const response = await fetch(
        isEditing ? `/api/crawl-targets/${formTarget.id}` : '/api/crawl-targets',
        {
          method: isEditing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formTarget),
        },
      );
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '수집 대상을 저장하지 못했습니다.');
      }

      setFormTarget(emptyTarget);
      setMessage(isEditing ? '수집 대상을 수정했습니다.' : '수집 대상을 저장했습니다.');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '수집 대상을 저장하지 못했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const startCrawl = async (targetId: number) => {
    setBusyId(targetId);
    setMessage(null);

    try {
      const response = await fetch('/api/crawl/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetId }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '수집을 시작하지 못했습니다.');
      }

      setMessage('저장된 대상으로 수집을 시작했습니다. 위 수집 상태에서 진행 상황을 확인하세요.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '수집을 시작하지 못했습니다.');
    } finally {
      setBusyId(null);
    }
  };

  const deleteTarget = async (targetId: number) => {
    setBusyId(targetId);
    setMessage(null);

    try {
      const response = await fetch(`/api/crawl-targets/${targetId}`, {
        method: 'DELETE',
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '수집 대상을 삭제하지 못했습니다.');
      }

      if (formTarget.id === targetId) setFormTarget(emptyTarget);
      setMessage('수집 대상을 삭제했습니다.');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '수집 대상을 삭제하지 못했습니다.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="grid min-w-0 gap-6">
      <form
        onSubmit={handleSubmit}
        className="grid min-w-0 gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-blue-600">
              {isEditing ? '수집 대상 수정' : '수집 대상'}
            </p>
            <h2 className="text-2xl font-extrabold">
              {isEditing ? '저장된 링크 편집' : '자주 쓰는 링크 저장'}
            </h2>
          </div>
          {isEditing && (
            <button
              type="button"
              onClick={() => setFormTarget(emptyTarget)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100"
            >
              새 대상 입력
            </button>
          )}
        </div>

        <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_180px]">
          <label className="block">
            <span className="mb-1 block text-sm font-bold">크리에이터 이름</span>
            <input
              value={formTarget.name}
              onChange={(event) =>
                setFormTarget((target) => ({ ...target, name: event.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="비워두면 링크에서 추정합니다"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-bold">플랫폼</span>
            <select
              value={formTarget.platform}
              onChange={(event) =>
                setFormTarget((target) => ({
                  ...target,
                  platform: event.target.value,
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="auto">자동 감지</option>
              <option value="marpple">마플샵</option>
              <option value="fanding">팬딩</option>
              <option value="witchform">윗치폼</option>
              <option value="smartstore">스마트스토어</option>
              <option value="generic">기타</option>
            </select>
          </label>
        </div>

        <label className="block">
          <span className="mb-1 block text-sm font-bold">상품 목록 링크</span>
          <input
            value={formTarget.url}
            onChange={(event) =>
              setFormTarget((target) => ({ ...target, url: event.target.value }))
            }
            required
            type="url"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="https://..."
          />
        </label>

        <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
          <input
            checked={formTarget.visible}
            onChange={(event) =>
              setFormTarget((target) => ({ ...target, visible: event.target.checked }))
            }
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300"
          />
          로컬 개발 환경에서만 브라우저 화면 보이기
        </label>

        <button
          disabled={isSaving}
          className="w-fit rounded-xl bg-slate-900 px-6 py-3 font-bold text-white hover:bg-slate-700 disabled:bg-slate-300"
        >
          {isSaving ? '저장 중...' : isEditing ? '수집 대상 수정' : '수집 대상 저장'}
        </button>
      </form>

      <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-extrabold">저장된 수집 대상</h2>
        </div>

        {targets.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-slate-500">
            아직 저장된 수집 대상이 없습니다.
          </div>
        ) : (
          targets.map((target) => (
            <div
              key={target.id}
              className="grid min-w-0 gap-3 border-b border-slate-100 px-4 py-3 text-sm last:border-b-0 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
            >
              <div className="min-w-0">
                <p className="font-bold">{target.name}</p>
                <p className="break-all text-slate-500 md:truncate">
                  {target.platform} · {target.url}
                </p>
                {target.visible && (
                  <p className="mt-1 text-xs font-bold text-blue-600">
                    로컬 브라우저 표시
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2 md:justify-end">
                <button
                  onClick={() => startCrawl(target.id)}
                  disabled={busyId === target.id}
                  className="rounded-lg bg-blue-600 px-3 py-2 font-bold text-white hover:bg-blue-700 disabled:bg-slate-300"
                >
                  {busyId === target.id ? '처리 중' : '수집 시작'}
                </button>
                <button
                  onClick={() => setFormTarget(target)}
                  className="rounded-lg border border-slate-300 px-3 py-2 font-bold text-slate-700 hover:bg-slate-100"
                >
                  수정
                </button>
                <button
                  onClick={() => deleteTarget(target.id)}
                  disabled={busyId === target.id}
                  className="rounded-lg border border-red-200 px-3 py-2 font-bold text-red-600 hover:bg-red-50 disabled:text-slate-300"
                >
                  삭제
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {message && (
        <div className="break-words rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {message}
        </div>
      )}
    </section>
  );
}
