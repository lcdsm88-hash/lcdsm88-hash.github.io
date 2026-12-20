# 원광쇼트산업 홈페이지 (`wonkwang-homepage/`)

시흥·안산·시화공단 금속 표면처리 업체 **원광쇼트산업**의 단일 페이지 홈페이지 파일 세트입니다.
외부 CDN·외부 폰트·외부 스크립트 없이 이 폴더만으로 완결되어 오프라인에서도 정상 표시됩니다.

## 폴더 구성

```
wonkwang-homepage/
├── index.html          # 홈페이지 본문 (SEO 메타·JSON-LD 포함)
├── style.css           # 스타일 (반응형, 외부 CDN 없음)
├── script.js           # 메뉴·갤러리 필터·사진 확대(라이트박스)·등장 효과
├── robots.txt          # 검색 로봇 안내 (네이버 Yeti·Googlebot 허용)
├── sitemap.xml         # 사이트맵 (이미지 태그 포함)
├── README.md           # 이 문서
└── images/
    ├── hero-factory.jpg      # 히어로 배경 (시흥 공장 자동 쇼트 설비)
    ├── og-image.jpg          # SNS 공유 이미지 (1200×630)
    ├── equipment/            # 보유장비 사진 10장 (3:4 세로·16:9 가로)
    └── gallery/              # 작업 전/후 사례 20쌍 (40장, 640×800)
```

## 배포 전에 바꿀 것 (필수)

1. [ ] **도메인 placeholder** — `YOUR-DOMAIN.co.kr` 을 실제 도메인으로 일괄 변경
   - `index.html` : `canonical`, `og:url`, `og:image`, `twitter:image`, JSON-LD의 `url`·`image`·`@id`
   - `robots.txt` : `Sitemap:` 주소
   - `sitemap.xml` : `<loc>`, `<image:loc>` 전체
2. [x] **전화번호 반영 완료** — 대표님 확인으로 공개 번호를 `010-2747-4369` 로 확정해 반영했습니다.
   - [x] `index.html` 의 `전화번호 준비 중` placeholder 4곳(상단바 · 오시는 길 · 견적·문의 · 푸터)을 `<a href="tel:010-2747-4369">010-2747-4369</a>` 로 교체
   - [x] 견적·문의 영역에 문자 링크 `<a href="sms:010-2747-4369">문자로 문의</a>` 추가
   - [x] JSON-LD `LocalBusiness` 스키마에 `"telephone": "+82-10-2747-4369"` 추가
   - 참고: 블로그 소개글에 적힌 `010-2230-9291` 은 공개 번호에서 제외했습니다(대표님 확인: `010-2747-4369` 사용).

## 사진 출처

- **네이버 플레이스** `원광쇼트산업` (place 1178671767) 업체 사진 120장 — 원본은 `wonkwang-photo-archive/place/`
- **네이버 블로그** `wonkwangshort` 전체 글 50편 + 공지 「원광쇼트 장비」 — 원본은 `wonkwang-photo-archive/blog/` (총 341장 + 장비 6장)
- 홈페이지에는 위 사진에서 고른 사례 18쌍(36장)과 보유장비 9장, 히어로·OG 이미지만 사용했습니다.
- **2026-12-20 추가**: 사장님이 보내주신 기계부품 블록 쇼트 작업 전·후 사진 5장 — 전·후 2쌍(갤러리 맨 앞 01·02번)과 행거쇼트기 부품 걸이 사진 1장(보유장비)으로 반영했습니다. 원본은 `attachments/2026-12-20/`에 있으며, 하단 `Galaxy S24 FE` 워터마크를 뺀 4:5 크롭본입니다.

## 배포·검색 등록 순서 (다음 단계)

1. GitHub Pages(또는 호스팅)에 `wonkwang-homepage/` 폴더를 그대로 업로드
2. 도메인 placeholder 치환 후 배포
3. **네이버 서치어드바이저** — 사이트 등록 + `robots.txt`·`sitemap.xml` 제출 + 페이지 수집 요청
4. **구글 서치 콘솔** — 도메인 속성 등록 + `sitemap.xml` 제출 + 색인 생성 요청
5. (선택) 네이버 플레이스·블로그 프로필에 홈페이지 주소(도메인) 연결
