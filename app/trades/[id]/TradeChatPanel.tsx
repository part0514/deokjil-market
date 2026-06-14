"use client";

import { FormEvent, useEffect, useMemo, useState } from 'react';

type ChatUser = {
  id: number;
  username: string;
};

type ChatMessage = {
  id: number;
  message: string;
  createdAt: string | Date;
  sender: ChatUser;
};

type ChatThread = {
  id: number;
  buyer: ChatUser;
  seller: ChatUser;
  messages: ChatMessage[];
};

type TradeChatPanelProps = {
  postId: number;
  currentUserId: number | null;
  isSeller: boolean;
  threads: ChatThread[];
};

function formatTime(value: string | Date) {
  return new Date(value).toLocaleString('ko-KR', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function TradeChatPanel({ postId, currentUserId, isSeller, threads }: TradeChatPanelProps) {
  const [activeThreadId, setActiveThreadId] = useState<number | null>(threads[0]?.id || null);
  const [threadMessages, setThreadMessages] = useState<Record<number, ChatMessage[]>>(
    Object.fromEntries(threads.map((thread) => [thread.id, thread.messages])),
  );
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeThread = useMemo(
    () => threads.find((thread) => thread.id === activeThreadId) || null,
    [activeThreadId, threads],
  );
  const activeMessages = activeThreadId ? threadMessages[activeThreadId] || [] : [];

  useEffect(() => {
    if (!activeThreadId) return;

    const loadMessages = async () => {
      const response = await fetch(`/api/trade-chats/${activeThreadId}/messages`, { cache: 'no-store' });
      if (!response.ok) return;
      const payload = await response.json();
      setThreadMessages((messages) => ({ ...messages, [activeThreadId]: payload.messages }));
    };

    loadMessages();
    const timer = window.setInterval(loadMessages, 5000);
    return () => window.clearInterval(timer);
  }, [activeThreadId]);

  const submitMessage = async (event: FormEvent) => {
    event.preventDefault();
    setMessage(null);

    if (!currentUserId) {
      setMessage('로그인 후 채팅할 수 있습니다.');
      return;
    }
    if (!draft.trim()) {
      setMessage('메시지를 입력해 주세요.');
      return;
    }

    setBusy(true);

    try {
      const url = activeThreadId ? `/api/trade-chats/${activeThreadId}/messages` : `/api/trades/${postId}/chat`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: draft }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || '메시지를 보내지 못했습니다.');

      const nextThreadId = payload.threadId || activeThreadId;
      if (payload.threadId && !activeThreadId) {
        setActiveThreadId(payload.threadId);
      }
      setThreadMessages((messages) => ({
        ...messages,
        [nextThreadId]: [...(messages[nextThreadId] || []), payload.message],
      }));
      setDraft('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '메시지를 보내지 못했습니다.');
    } finally {
      setBusy(false);
    }
  };

  if (!currentUserId) {
    return (
      <section className="rounded-none border-y border-slate-200 bg-white p-4 sm:rounded-lg sm:border sm:p-5 sm:shadow-sm">
        <h2 className="text-lg font-extrabold">1:1 채팅</h2>
        <p className="mt-2 text-sm text-slate-500">로그인 후 판매자와 채팅할 수 있습니다.</p>
      </section>
    );
  }

  return (
    <section className="grid min-h-[calc(100dvh-180px)] gap-0 rounded-none border-y border-slate-200 bg-white shadow-sm sm:min-h-[70vh] sm:gap-4 sm:rounded-lg sm:border sm:p-5">
      <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:px-0 sm:pb-4 sm:pt-0">
        <div>
          <h2 className="text-lg font-extrabold sm:text-xl">1:1 채팅</h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            {isSeller ? '이 상품에 들어온 구매자별 채팅입니다.' : '판매자에게 바로 메시지를 보낼 수 있습니다.'}
          </p>
        </div>
        {activeThread && (
          <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            {isSeller ? activeThread.buyer.username : activeThread.seller.username}
          </span>
        )}
      </div>

      <div className={isSeller ? 'grid gap-0 lg:grid-cols-[260px_1fr] lg:gap-4' : 'grid gap-0'}>
        {isSeller && (
          <div className="flex gap-2 overflow-x-auto border-b border-slate-100 p-3 lg:grid lg:h-[62vh] lg:content-start lg:overflow-y-auto lg:overflow-x-hidden lg:border-b-0 lg:border-r lg:p-0 lg:pr-4">
            {threads.length === 0 ? (
              <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">아직 채팅이 없습니다.</p>
            ) : (
              threads.map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => setActiveThreadId(thread.id)}
                  className={[
                    'shrink-0 rounded-lg border px-3 py-2 text-left text-sm font-bold',
                    activeThreadId === thread.id
                      ? 'border-slate-950 bg-slate-950 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                  ].join(' ')}
                >
                  {thread.buyer.username}
                </button>
              ))
            )}
          </div>
        )}

        <div className="grid min-w-0 gap-0 sm:gap-3">
          <div className="grid h-[calc(100dvh-360px)] min-h-[320px] content-start gap-2 overflow-y-auto bg-slate-50 p-4 sm:h-[58vh] sm:rounded-lg">
            {activeMessages.length === 0 ? (
              <p className="self-center text-center text-sm text-slate-500">
                {isSeller ? '아직 선택할 채팅이 없습니다.' : '첫 메시지를 보내 채팅을 시작하세요.'}
              </p>
            ) : (
              activeMessages.map((item) => {
                const mine = item.sender.id === currentUserId;
                return (
                  <div key={item.id} className={mine ? 'justify-self-end text-right' : 'justify-self-start text-left'}>
                    <p className="mb-1 text-xs font-bold text-slate-500">{item.sender.username} · {formatTime(item.createdAt)}</p>
                    <div
                      className={[
                        'max-w-[78vw] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm leading-5 sm:max-w-[520px]',
                        mine ? 'bg-blue-600 text-white' : 'border border-slate-200 bg-white text-slate-800',
                      ].join(' ')}
                    >
                      {item.message}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={submitMessage} className="sticky bottom-0 grid gap-2 border-t border-slate-100 bg-white p-3 sm:static sm:border-t-0 sm:p-0">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              rows={3}
              maxLength={1000}
              disabled={isSeller && threads.length === 0}
              placeholder={isSeller && threads.length === 0 ? '구매자가 메시지를 보내면 답장할 수 있습니다.' : '메시지를 입력하세요.'}
              className="min-h-20 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
            />
            <button
              disabled={busy || (isSeller && threads.length === 0)}
              className="h-11 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-slate-300"
            >
              {busy ? '전송 중...' : '보내기'}
            </button>
          </form>
        </div>
      </div>

      {message && <div className="mx-3 mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900 sm:mx-0 sm:mb-0">{message}</div>}
    </section>
  );
}
