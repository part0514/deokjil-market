import nodemailer from 'nodemailer';

type VerificationEmailParams = {
  to: string;
  code: string;
  ttlMinutes: number;
};

type MailProvider = {
  name: string;
  from: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
};

function readEnv(name: string) {
  return process.env[name]?.trim();
}

function createProvider(name: string, prefix: string, defaults?: Partial<Pick<MailProvider, 'host' | 'port' | 'secure'>>) {
  const host = readEnv(`${prefix}_SMTP_HOST`) || defaults?.host;
  const user = readEnv(`${prefix}_SMTP_USER`);
  const pass = readEnv(`${prefix}_SMTP_PASSWORD`);

  if (!host || !user || !pass) {
    return null;
  }

  const port = Number(readEnv(`${prefix}_SMTP_PORT`) || defaults?.port || 587);
  const secureValue = readEnv(`${prefix}_SMTP_SECURE`);

  return {
    name,
    from: readEnv(`${prefix}_SMTP_FROM`) || user,
    host,
    port,
    secure: secureValue ? secureValue.toLowerCase() === 'true' : defaults?.secure ?? port === 465,
    user,
    pass,
  };
}

function createLegacyProvider() {
  const host = readEnv('SMTP_HOST');
  const user = readEnv('SMTP_USER');
  const pass = readEnv('SMTP_PASSWORD');

  if (!host || !user || !pass) {
    return null;
  }

  const port = Number(readEnv('SMTP_PORT') || 587);

  return {
    name: 'default',
    from: readEnv('SMTP_FROM') || user,
    host,
    port,
    secure: (readEnv('SMTP_SECURE') || '').toLowerCase() === 'true' || port === 465,
    user,
    pass,
  };
}

function getProviders() {
  const providers = {
    naver: createProvider('naver', 'NAVER', {
      host: 'smtp.naver.com',
      port: 587,
      secure: false,
    }),
    gmail: createProvider('gmail', 'GMAIL', {
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
    }),
    default: createLegacyProvider(),
  };

  const order = (readEnv('SMTP_PROVIDER_ORDER') || 'naver,gmail,default')
    .split(',')
    .map((provider) => provider.trim().toLowerCase())
    .filter(Boolean);

  return order
    .map((provider) => providers[provider as keyof typeof providers])
    .filter((provider): provider is MailProvider => Boolean(provider));
}

function createTransport(provider: MailProvider) {
  return nodemailer.createTransport({
    host: provider.host,
    port: provider.port,
    secure: provider.secure,
    auth: { user: provider.user, pass: provider.pass },
  });
}

export async function sendVerificationEmail({ to, code, ttlMinutes }: VerificationEmailParams) {
  const siteName = process.env.SITE_NAME || '덕질마켓';
  const providers = getProviders();

  if (!providers.length) {
    throw new Error('No SMTP provider is configured');
  }

  let lastError: unknown;

  for (const provider of providers) {
    try {
      await createTransport(provider).sendMail({
        from: provider.from,
        to,
        subject: `[${siteName}] 이메일 인증번호 안내`,
        text: [
          `${siteName} 회원가입 이메일 인증번호입니다.`,
          '',
          `인증번호: ${code}`,
          `유효시간: ${ttlMinutes}분`,
          '',
          '본인이 요청하지 않았다면 이 메일을 무시해 주세요.',
        ].join('\n'),
        html: `
          <div style="font-family:Arial,sans-serif;line-height:1.6;color:#0f172a">
            <h2 style="margin:0 0 12px">${siteName} 이메일 인증번호 안내</h2>
            <p>회원가입을 계속하려면 아래 인증번호를 입력해 주세요.</p>
            <p style="font-size:28px;font-weight:700;letter-spacing:4px;margin:20px 0">${code}</p>
            <p>인증번호는 ${ttlMinutes}분 동안 유효합니다.</p>
            <p style="color:#64748b;font-size:13px">본인이 요청하지 않았다면 이 메일을 무시해 주세요.</p>
          </div>
        `,
      });
      return;
    } catch (error) {
      lastError = error;
      console.error(`Verification email failed with ${provider.name}:`, error);
    }
  }

  throw lastError || new Error('Email delivery failed');
}
