import {
  crawlMarppleTargets,
  detectPlatform,
  inferCreatorName,
  type CrawlResult,
  type CrawlTarget,
} from '@/lib/marppleCrawler';
import { prisma } from '@/lib/prisma';

type CrawlJobStatus = 'idle' | 'running' | 'completed' | 'failed' | 'stopped';

type CrawlProgress = {
  current: number;
  total: number;
  label: string;
};

type CrawlJob = {
  id: string | null;
  status: CrawlJobStatus;
  target: CrawlTarget | null;
  logs: string[];
  progress: CrawlProgress;
  result: CrawlResult[] | null;
  error: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  controller: AbortController | null;
};

type PublicCrawlJob = Omit<CrawlJob, 'controller'> & {
  isRunning: boolean;
};

const globalForJobs = globalThis as unknown as {
  goodsCrawlJob?: CrawlJob;
};

function getJob() {
  if (!globalForJobs.goodsCrawlJob) {
    globalForJobs.goodsCrawlJob = {
      id: null,
      status: 'idle',
      target: null,
      logs: [],
      progress: { current: 0, total: 0, label: '대기 중' },
      result: null,
      error: null,
      startedAt: null,
      finishedAt: null,
      controller: null,
    };
  }

  return globalForJobs.goodsCrawlJob;
}

function serializeJob(job: CrawlJob): PublicCrawlJob {
  const { controller, ...publicJob } = job;
  void controller;

  return {
    ...publicJob,
    isRunning: job.status === 'running',
  };
}

function addLog(job: CrawlJob, message: string) {
  const time = new Intl.DateTimeFormat('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date());

  job.logs = [...job.logs, `[${time}] ${message}`].slice(-200);
}

async function saveCrawlHistory(
  target: CrawlTarget,
  status: 'completed' | 'failed' | 'stopped',
  result?: CrawlResult[],
  error?: string | null,
) {
  const summary = result?.[0];

  await prisma.crawlHistory.create({
    data: {
      targetName: summary?.targetName || target.name,
      platform: summary?.platform || String(target.platform || '기타'),
      url: target.url,
      foundCount: summary?.foundCount || 0,
      savedCount: summary?.savedCount || 0,
      newCount: summary?.newCount || 0,
      existingCount: summary?.existingCount || 0,
      priceChangedCount: summary?.priceChangedCount || 0,
      unavailableCount: summary?.unavailableCount || 0,
      status,
      error: error || null,
    },
  });
}

export function getCrawlJob() {
  return serializeJob(getJob());
}

export function stopCrawlJob() {
  const job = getJob();

  if (job.status !== 'running' || !job.controller) {
    return serializeJob(job);
  }

  addLog(job, '수집 중지 요청을 보냈습니다.');
  job.controller.abort();

  return serializeJob(job);
}

export function startCrawlJob(input: {
  url: string;
  name?: string;
  platform?: string;
  visible?: boolean;
}) {
  const job = getJob();

  if (job.status === 'running') {
    throw new Error('이미 수집 작업이 실행 중입니다.');
  }

  const url = input.url.trim();

  if (!url) {
    throw new Error('수집할 링크를 입력해 주세요.');
  }

  const platform = input.platform && input.platform !== 'auto' ? input.platform : detectPlatform(url);
  const target: CrawlTarget = {
    name: input.name?.trim() || inferCreatorName(url),
    url,
    platform,
  };
  const controller = new AbortController();

  Object.assign(job, {
    id: Date.now().toString(),
    status: 'running' as CrawlJobStatus,
    target,
    logs: [],
    progress: { current: 0, total: 0, label: '시작 준비 중' },
    result: null,
    error: null,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    controller,
  });

  addLog(job, `${target.name} 수집을 시작합니다.`);

  void crawlMarppleTargets([target], {
    visible: input.visible,
    signal: controller.signal,
    onLog: (message) => addLog(job, message),
    onProgress: (progress) => {
      job.progress = progress;
    },
  })
    .then((result) => {
      job.status = 'completed';
      job.result = result;
      job.progress = { current: 1, total: 1, label: '수집 완료' };
      job.finishedAt = new Date().toISOString();
      job.controller = null;
      addLog(job, '수집이 완료되었습니다.');
      void saveCrawlHistory(target, 'completed', result);
    })
    .catch((error) => {
      job.finishedAt = new Date().toISOString();
      job.controller = null;

      if (
        controller.signal.aborted ||
        (error instanceof Error && error.message === 'CRAWL_ABORTED')
      ) {
        job.status = 'stopped';
        job.progress = { current: 0, total: 0, label: '중지됨' };
        addLog(job, '수집이 중지되었습니다.');
        void saveCrawlHistory(target, 'stopped');
        return;
      }

      job.status = 'failed';
      job.error = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
      addLog(job, `오류: ${job.error}`);
      void saveCrawlHistory(target, 'failed', undefined, job.error);
    });

  return serializeJob(job);
}
