"use client";

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function SignupForm() {
  const router = useRouter();
  const [emailLocalPart, setEmailLocalPart] = useState('');
  const [emailDomain, setEmailDomain] = useState('naver.com');
  const [message, setMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const email = emailLocalPart.trim() ? `${emailLocalPart.trim()}@${emailDomain}` : '';

  const sendVerificationCode = async () => {
    setMessage(null);
    setSuccessMessage(null);

    if (!email.trim()) {
      setMessage('이메일 앞부분을 입력해 주세요.');
      return;
    }

    setIsSendingCode(true);

    try {
      const response = await fetch('/api/auth/email-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '인증번호를 보내지 못했습니다.');
      }

      setSuccessMessage(`${email}로 인증번호를 보냈습니다.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '인증번호를 보내지 못했습니다.');
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);
    setSuccessMessage(null);

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get('password') || '');
    const confirmPassword = String(formData.get('confirmPassword') || '');

    if (!email) {
      setMessage('이메일 앞부분을 입력해 주세요.');
      setIsSubmitting(false);
      return;
    }

    if (password !== confirmPassword) {
      setMessage('비밀번호 확인이 일치하지 않습니다.');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          username: formData.get('username'),
          password,
          verificationCode: formData.get('verificationCode'),
          termsAgreed: formData.get('termsAgreed') === 'on',
          privacyAgreed: formData.get('privacyAgreed') === 'on',
          emailMarketingConsent: formData.get('emailMarketingConsent') === 'on',
          smsMarketingConsent: formData.get('smsMarketingConsent') === 'on',
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '회원가입하지 못했습니다.');
      }

      router.replace('/');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '회원가입하지 못했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <label className="block">
        <span className="mb-1 block text-sm font-bold">이메일</span>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <div className="grid grid-cols-[1fr_auto_150px] items-center rounded-lg border border-slate-300 bg-white focus-within:border-blue-500">
            <input
              required
              type="text"
              inputMode="email"
              autoComplete="email"
              value={emailLocalPart}
              onChange={(event) => setEmailLocalPart(event.target.value.replace(/@.*/, ''))}
              className="min-w-0 rounded-l-lg px-3 py-2 outline-none"
              placeholder="이메일"
            />
            <span className="px-1 text-sm font-bold text-slate-400">@</span>
            <select
              value={emailDomain}
              onChange={(event) => setEmailDomain(event.target.value)}
              className="h-full rounded-r-lg border-l border-slate-200 bg-slate-50 px-2 py-2 text-sm font-bold text-slate-700 outline-none"
            >
              <option value="naver.com">naver.com</option>
              <option value="gmail.com">gmail.com</option>
            </select>
          </div>
          <button
            type="button"
            onClick={sendVerificationCode}
            disabled={isSendingCode}
            className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700 hover:bg-blue-100 disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
          >
            {isSendingCode ? '발송 중...' : '인증번호 받기'}
          </button>
        </div>
        {email && <span className="mt-1 block text-xs text-slate-500">인증 메일 수신 주소: {email}</span>}
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-bold">이메일 인증번호</span>
        <input
          name="verificationCode"
          required
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="6자리 숫자"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-bold">닉네임</span>
        <input
          name="username"
          required
          minLength={2}
          maxLength={20}
          autoComplete="nickname"
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="덕질러"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-bold">비밀번호</span>
        <input
          name="password"
          required
          minLength={6}
          type="password"
          autoComplete="new-password"
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="6자 이상"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-bold">비밀번호 확인</span>
        <input
          name="confirmPassword"
          required
          minLength={6}
          type="password"
          autoComplete="new-password"
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="비밀번호 다시 입력"
        />
      </label>

      <fieldset className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <legend className="px-1 text-sm font-bold text-slate-800">약관 동의</legend>
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input name="termsAgreed" required type="checkbox" className="mt-1 h-4 w-4 rounded border-slate-300" />
          <span>[필수] 이용약관 동의</span>
        </label>
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input name="privacyAgreed" required type="checkbox" className="mt-1 h-4 w-4 rounded border-slate-300" />
          <span>[필수] 개인정보 처리방침 동의</span>
        </label>
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input name="emailMarketingConsent" type="checkbox" className="mt-1 h-4 w-4 rounded border-slate-300" />
          <span>[선택] 이메일 광고성 정보 수신 동의</span>
        </label>
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input name="smsMarketingConsent" type="checkbox" className="mt-1 h-4 w-4 rounded border-slate-300" />
          <span>[선택] SMS 광고성 정보 수신 동의</span>
        </label>
      </fieldset>

      <button
        disabled={isSubmitting}
        className="rounded-lg bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:bg-slate-300"
      >
        {isSubmitting ? '가입 중...' : '회원가입'}
      </button>

      {successMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {successMessage}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {message}
        </div>
      )}

      <p className="text-center text-sm text-slate-500">
        이미 계정이 있다면{' '}
        <Link href="/login" className="font-bold text-blue-600 hover:text-blue-800">
          로그인
        </Link>
      </p>
    </form>
  );
}
