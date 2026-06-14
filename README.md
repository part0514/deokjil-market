# 덕질마켓

여러 플랫폼의 굿즈를 한곳에서 모아보고, 관리자 화면에서 상품과 수집 링크를 운영하는 Next.js 앱입니다.

## 주요 기능

- 굿즈 목록 검색, 크리에이터 필터, 가격/이름 정렬
- 상품 카드 찜하기와 `/favorites` 찜 전용 페이지
- 아크릴, 포토카드, 키링 등 `/categories` 종류별 모아보기
- 상품 상세 페이지와 외부 구매처 이동
- 관리자 즉시 크롤링
- 자주 쓰는 크롤링 대상 저장, 수정, 삭제, 재수집
- 상품 수동 추가, 수정, 삭제
- 상품 종류 수동 지정과 상품명 기반 자동 추정
- 관리자 상품 검색, 필터, 페이지네이션
- 선택 상품 일괄 편집
- 관리자 대시보드와 크롤링 히스토리
- 관리자 비밀번호 변경
- 크롤링 결과의 신규/기존/가격 변경/품절 가능 카운트 표시
- 상품 카드의 신규, 가격 변경, 품절 가능 배지

## 실행

```bash
npm install
npx prisma db push
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다.

관리자 화면은 `http://localhost:3000/admin/products`입니다.

## 다른 사람이 접속하게 실행

같은 와이파이 또는 같은 공유기 안에서 접속하게 하려면 개발 서버를 외부 접속 허용 모드로 실행합니다.

```bash
npm run dev:public
```

현재 PC의 로컬 네트워크 주소가 `192.168.45.203`이라면, 다른 기기에서는 아래 주소로 접속합니다.

```text
http://192.168.45.203:3000
```

운영 모드로 열 때는 먼저 빌드한 뒤 실행합니다.

```bash
npm run build
npm run start:public
```

인터넷 전체에 공개하려면 공유기 포트 포워딩, Cloudflare Tunnel, ngrok 같은 터널, 또는 VPS 배포가 필요합니다. 현재 앱은 SQLite 파일(`prisma/dev.db`)에 데이터를 저장하므로 Vercel 같은 서버리스 배포보다는 한 대의 서버/VPS에서 계속 실행하는 방식이 잘 맞습니다.

임시로 인터넷 공개 URL을 만들 때는 서버를 켠 상태에서 다른 터미널에 아래 명령을 실행합니다.

```bash
npm run tunnel
```

실행하면 `https://...loca.lt` 형태의 주소가 출력됩니다. 그 주소를 공유하면 외부 사람도 접속할 수 있습니다. 터미널을 끄거나 PC가 절전 상태가 되면 공개 URL도 같이 닫힙니다.

## 컴퓨터가 꺼져도 운영하기

내 PC가 꺼져도 계속 열려 있으려면 이 프로젝트를 24시간 켜져 있는 VPS 또는 개인 서버에 올려야 합니다. 이 앱은 SQLite DB와 크롤링 기능을 사용하므로 Docker로 한 서버에서 계속 실행하는 방식을 권장합니다.

서버에 Docker와 Docker Compose를 설치한 뒤 프로젝트를 올리고, `.env.production.example`을 참고해서 서버의 `.env`를 만듭니다.

```env
ADMIN_SESSION_SECRET="길고_랜덤한_문자열"
ADMIN_USERNAME="admin"
ADMIN_PASSWORD="반드시_바꾼_비밀번호"
```

그다음 서버에서 실행합니다.

```bash
npm run docker:up
```

서비스 로그는 아래 명령으로 봅니다.

```bash
npm run docker:logs
```

중지할 때는 아래 명령을 사용합니다.

```bash
npm run docker:down
```

Docker 설정은 서버가 재부팅되어도 앱을 다시 실행하도록 `restart: unless-stopped`를 사용합니다. 상품 DB는 `data/dev.db`에 저장되므로 컨테이너를 새로 만들어도 유지됩니다. 서버 방화벽에서 `3000` 포트를 열면 `http://서버IP:3000`으로 접속할 수 있고, 도메인을 붙이고 싶다면 Nginx나 Cloudflare를 앞에 두면 됩니다.

현재 로컬 DB까지 포함한 서버 업로드용 압축 파일은 아래 명령으로 만듭니다.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\prepareProduction.ps1
```

생성된 `dist/deokjil-market-deploy.zip`을 서버에 올리고 압축을 푼 뒤 아래 명령을 실행하면 됩니다.

```bash
chmod +x deploy/install-ubuntu.sh
sudo ./deploy/install-ubuntu.sh
```

Oracle Cloud VM을 만든 뒤에는 아래 명령으로 현재 PC에서 바로 업로드와 설치를 끝낼 수 있습니다.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\deployToOracle.ps1 -ServerIp 서버IP
```

## 데이터베이스

개발 환경은 SQLite를 사용합니다.

```env
DATABASE_URL="file:./dev.db"
ADMIN_USERNAME="admin"
ADMIN_PASSWORD="admin123"
ADMIN_SESSION_SECRET="change-this-local-secret"
```

Prisma 스키마를 바꾼 뒤에는 아래 명령으로 DB와 Prisma Client를 갱신합니다.

```bash
npx prisma db push
```

## 관리자 사용법

관리자 화면은 `/admin/login`에서 로그인한 뒤 사용할 수 있습니다. `.env`에 관리자 계정이 없으면 개발용 기본값 `admin / admin123`으로 동작합니다. 실제 운영 전에는 반드시 `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`을 바꿔주세요.

로그인한 관리자는 메인 화면의 상품 카드에서 `관리자 수정` 버튼으로 바로 편집 화면에 들어갈 수 있습니다.

관리자 콘솔에서는 상품명, 크리에이터, 종류, 플랫폼, 상태로 상품을 검색하고 필터링할 수 있습니다. 선택한 상품은 종류 변경, 플랫폼 변경, 품절 가능 해제, 삭제를 일괄 처리할 수 있습니다.

### 즉시 수집

관리자 상단의 “링크에서 굿즈 가져오기”에 상품 목록 URL을 넣고 수집을 시작합니다.

지원 플랫폼:

- 마플샵
- 팬딩
- 윗치폼
- 기타 사이트

### 수집 대상 저장

자주 쓰는 크리에이터 상품 목록 URL은 “자주 쓰는 링크 저장”에 저장해둘 수 있습니다. 저장된 대상은 수정, 삭제, 수집 시작이 가능합니다.

### 상품 직접 관리

크롤링으로 가져오지 못한 상품은 직접 추가할 수 있습니다. 최근 저장된 굿즈 목록에서 수정과 삭제도 가능합니다.

## 상태 표시 기준

- 신규: 생성된 지 3일 이내인 상품
- 가격 변경: 최근 7일 안에 가격이 바뀐 상품
- 품절 가능: 같은 크리에이터를 다시 수집했을 때 이번 목록에서 확인되지 않은 상품

“품절 가능”은 판매처의 확정 품절 상태가 아니라, 최근 수집 결과에서 누락되었다는 운영용 신호입니다. 실제 판매 가능 여부는 상품 상세의 공식 판매처에서 확인해야 합니다.

## 유용한 명령

```bash
npm run dev
npm run build
npm run lint
npm run crawl:marpple
```
