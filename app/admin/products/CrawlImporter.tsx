"use client";

import { FormEvent, useEffect, useMemo, useState } from 'react';

type CrawlStatus = 'idle' | 'running' | 'completed' | 'failed' | 'stopped';

type CrawlJob = {
  id: string | null;
  status: CrawlStatus;
  isRunning: boolean;
  logs: string[];
  progress: {
    current: number;
    total: number;
    label: string;
  };
  result: Array<{
    targetName: string;
    platform: string;
    foundCount: number;
    savedCount: number;
    newCount: number;
    existingCount: number;
    priceChangedCount: number;
    unavailableCount: number;
  }> | null;
  error: string | null;
};

const emptyJob: CrawlJob = {
  id: null,
  status: 'idle',
  isRunning: false,
  logs: [],
  progress: { current: 0, total: 0, label: '대기 중' },
  result: null,
  error: null,
};

const statusLabels: Record<CrawlStatus, string> = {
  idle: '대기 중',
  running: '수집 중',
  completed: '완료',
  failed: '오류',
  stopped: '중지됨',
};

async function fetchJob() {
  const response = await fetch('/api/crawl/status', { cache: 'no-store' });
  return (await response.json()) as CrawlJob;
}

export default function CrawlImporter() {
  const [job, setJob] = useState<CrawlJob>(emptyJob);
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const progressPercent = useMemo(() => {
    if (!job.progress.total) return job.isRunning ? 10 : 0;
    return Math.min(100, Math.round((job.progress.current / job.progress.total) * 100));
  }, [job.progress, job.isRunning]);

  useEffect(() => {
    let isMounted = true;

    const refresh = async () => {
      try {
        const nextJob = await fetchJob();
        if (isMounted) setJob(nextJob);
      } catch {
        if (isMounted) setMessage('수집 상태를 불러오지 못했습니다.');
      }
    };

    void refresh();
    const timer = window.setInterval(refresh, job.isRunning ? 1000 : 3000);

    return () => {
      isMounted = false;
      window.clearInterval(timer);
    };
  }, [job.isRunning]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch('/api/crawl/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: formData.get('platform'),
          url: formData.get('url'),
          name: formData.get('name'),
          visible: formData.get('visible') === 'on',
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '수집을 시작하지 못했습니다.');
      }

      setJob(payload);
      setMessage('수집을 시작했습니다. 아래 로그에서 진행 상황을 확인할 수 있습니다.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '수집을 시작하지 못했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStop = async () => {
    setMessage(null);

    const response = await fetch('/api/crawl/stop', { method: 'POST' });
    const payload = await response.json();
    setJob(payload);
    setMessage('수집 중지 요청을 보냈습니다.');
  };

  const summary = job.result?.[0];

  return (
    <div className="grid min-w-0 gap-6">
      <form
        onSubmit={handleSubmit}
        className="grid min-w-0 gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <p className="text-sm font-bold text-blue-600">즉시 수집</p>
          <h2 className="text-2xl font-extrabold">링크에서 굿즈 가져오기</h2>
        </div>

        <label className="block">
          <span className="mb-1 block text-sm font-bold">플랫폼</span>
          <select
            name="platform"
            defaultValue="auto"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            disabled={job.isRunning || isSubmitting}
          >
            <option value="auto">자동 감지</option>
            <option value="marpple">마플샵</option>
            <option value="fanding">팬딩</option>
            <option value="witchform">윗치폼</option>
            <option value="smartstore">스마트스토어</option>
            <option value="generic">기타 사이트</option>
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-bold">크리에이터 상품 목록 링크</span>
          <input
            name="url"
            required
            type="url"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="마플샵, 팬딩, 윗치폼 링크를 붙여넣으세요"
            disabled={job.isRunning || isSubmitting}
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-bold">표시할 크리에이터 이름</span>
          <input
            name="name"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="비워두면 링크에서 자동으로 추정합니다"
            disabled={job.isRunning || isSubmitting}
          />
        </label>

        <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
          <input
            name="visible"
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300"
            disabled={job.isRunning || isSubmitting}
          />
          로컬 개발 환경에서만 브라우저 화면 보이기
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            className="rounded-xl bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            disabled={job.isRunning || isSubmitting}
          >
            {isSubmitting ? '시작 중...' : '링크에서 굿즈 자동 수집하기'}
          </button>
          <button
            type="button"
            onClick={handleStop}
            disabled={!job.isRunning}
            className="rounded-xl border border-red-300 bg-white px-6 py-3 font-bold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300"
          >
            수집 멈추기
          </button>
        </div>
      </form>

      <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-blue-600">수집 상태</p>
            <h2 className="text-2xl font-extrabold">{statusLabels[job.status]}</h2>
          </div>
          {summary && (
            <div className="text-right text-sm text-slate-600">
              <p className="font-bold text-slate-900">{summary.targetName}</p>
              <p>
                발견 {summary.foundCount}개 · 저장 {summary.savedCount}개
              </p>
            </div>
          )}
        </div>

        {summary && (
          <div className="mb-4 grid gap-2 sm:grid-cols-4">
            <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700">
              신규 {summary.newCount}개
            </div>
            <div className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700">
              기존 {summary.existingCount}개
            </div>
            <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-bold text-amber-700">
              가격 변경 {summary.priceChangedCount}개
            </div>
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
              품절 가능 {summary.unavailableCount}개
            </div>
          </div>
        )}

        <div className="mb-3 h-3 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${progressPercent}%` }} />
        </div>

        <p className="mb-4 text-sm text-slate-600">
          {job.progress.label}
          {job.progress.total > 0 ? ` (${job.progress.current}/${job.progress.total})` : ''}
        </p>

        {message && (
          <div className="mb-4 break-words rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            {message}
          </div>
        )}

        {job.error && (
          <div className="mb-4 break-words rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {job.error}
          </div>
        )}

        <details
          className="rounded-lg border border-slate-200 bg-slate-50"
          open={job.isRunning || job.status === 'failed'}
        >
          <summary className="cursor-pointer px-4 py-3 text-sm font-bold text-slate-700">
            수집 로그 {job.logs.length > 0 ? `(${job.logs.length})` : ''}
          </summary>
          <div className="mx-4 mb-4 max-h-36 min-w-0 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-100">
          {job.logs.length > 0 ? (
            job.logs.map((log, index) => (
              <p key={`${log}-${index}`} className="break-all whitespace-pre-wrap">
                {log}
              </p>
            ))
          ) : (
            <p className="text-slate-400">아직 수집 로그가 없습니다.</p>
          )}
          </div>
        </details>
      </section>
    </div>
  );
}
