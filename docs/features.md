# Memora Frontend — Lộ trình chức năng

Các chức năng F0–F18 được dùng chung mã với repo `memora-api` (`docs/features.md`). File này chỉ ghi phần **Frontend** của từng chức năng.
Cấu trúc thư mục và các quyết định kỹ thuật xem ở [architecture.md](architecture.md).

**Trạng thái:** tiêu đề có ✅ là chức năng đã làm xong (code, test, tài liệu). Chưa có ✅ là chưa làm hoặc đang làm dở.

## Thứ tự

```
F0 Nền tảng ─► F1 Auth ─► F2 Hồ sơ ─► F3 Deck ─► F4 Card ─► F5 Học + Review today + Tiến độ cơ bản ─► F6 AI ─► F11 Trắc nghiệm ─► F9 Dashboard nâng cao ─► F10 Hoàn thiện
```

- **F5 lên production ngày 18/10** để người dùng thử bắt đầu học thật, lấy dữ liệu cho mô hình HLR phía API.
- **Tiến độ cơ bản nằm trong F5** vì "theo dõi tiến độ" là yêu cầu bắt buộc của đề tài; F9 chỉ còn phần biểu đồ nâng cao.
- **Khi trễ lịch:** ưu tiên phần bắt buộc (F1–F5), sau đó mới tới phần mở rộng (F11, F9). F6 (AI) là phần cắt đầu tiên.
- **Chốt dùng SM-2 (28/10):** F7–F8 (HLR) không làm. Bổ sung F14 kiểm tra trình độ, F15 phân loại theo lứa tuổi / cấp độ, F16 gói Premium + dùng thử + VNPay, F17 độ khó của từ do AI chấm, F18 hệ thống quản trị.

---

## F0 — Nền tảng ✅

- **Scaffold:** `npm create astro@latest`, sau đó `astro add cloudflare react tailwind`. Bật TypeScript strict, cài ESLint + Prettier.
- **Giao diện:** đưa design tokens từ Figma vào Tailwind; dựng `AppLayout` và `AuthLayout`; tạo sẵn các route rỗng.
- **Gọi API:**
  - `src/pages/api/[...path].ts` proxy sang API worker qua Service Binding `API`.
  - Khi dev local, proxy tới `API_DEV_URL` (mặc định `http://localhost:8787`).
  - `src/lib/api.ts`: wrapper `fetch` xử lý lỗi chung.
- **CI/CD:**
  - PR: lint, `astro check`, test.
  - Push vào `main`: deploy production (không có staging).

**Hoàn thành khi:** trang production gọi được `/api/v1/health`.

## F1 — Xác thực ✅

- **Form:** `LoginForm` và `RegisterForm` dùng zod để validate, hiển thị lỗi trả về từ API.
- **`src/middleware.ts`:** gọi `/v1/me`, gán `Astro.locals.user`, chuyển về `/login` nếu chưa đăng nhập. Chỉ `/`, `/login`, `/register` không cần đăng nhập.
- **`lib/api.ts`:** khi gặp 401 thì gọi `/auth/refresh` rồi thử lại request **1 lần**.
- **Token:** JS không bao giờ đọc token. Token nằm trong cookie `httpOnly` do API đặt.

**Hoàn thành khi:**

- Reload trang vẫn giữ phiên.
- Sau 15 phút vẫn dùng tiếp được (token tự làm mới).
- Đã đăng xuất thì bấm back không vào lại được.

## F2 — Hồ sơ ✅

- Trang `profile.astro` có:
  - Sửa tên, trình độ, số thẻ mới mỗi ngày, timezone. Timezone mặc định lấy từ `Intl.DateTimeFormat().resolvedOptions().timeZone`.
  - Đổi mật khẩu.
  - Đăng xuất.

## F3 — Deck ✅

- **`decks/index.astro`:** render SSR. Search và phân trang qua query string `?q=&page=`, không cần island.
- **Form:** tạo / sửa deck; xác nhận trước khi xóa; có trạng thái rỗng khi chưa có deck.

## F4 — Card ✅

- **`CardTable` (island):**
  - Thêm và sửa thẻ trong modal `CardFormDialog` (`src/components/deck/`). Thêm: Enter để lưu, modal giữ mở để nhập tiếp; sửa: điền sẵn giá trị cũ, lưu xong thì đóng. Bấm đúp vào dòng cũng mở modal sửa.
  - Đóng modal sau khi thêm, hoặc xóa thẻ, thì tải lại trang bằng ClientRouter để phần SSR (số từ, tiến độ, nút Học) cập nhật.
  - Xóa thẻ có xác nhận.
  - Hiển thị các từ bị trùng mà API trả về.
- **`CardImport`:**
  - Chọn file CSV hoặc dán text.
  - Xem trước, hiện lỗi theo từng dòng.
  - Xác nhận để import.

## F5 — Chế độ học + Review today ✅

- **`FlashcardSession` (island):**
  - Lật thẻ bằng CSS 3D.
  - Phím tắt: Space / Enter để lật, ← / → để chuyển thẻ, 1 = "Chưa nhớ", 2 = "Đã nhớ", P để phát âm.
  - Xáo trộn các thẻ chưa chấm.
  - Hai nút "Đã nhớ" / "Chưa nhớ", chỉ bấm được sau khi đã lật thẻ.
- **Gửi kết quả:**
  - Đo `responseMs` từ lúc thẻ hiện ra đến lúc lật (thời gian nhớ lại). Kế hoạch ban đầu đo từ lúc lật đến lúc bấm, nhưng khoảng đó chỉ là thời gian quyết định, không phản ánh trí nhớ.
  - Gửi `POST /reviews` kèm `clientReviewId` (uuid) để chống ghi trùng.
  - Khóa nút trong lúc đang gửi.
- **Màn kết thúc phiên:** thống kê số thẻ nhớ / chưa nhớ, có nút học lại các thẻ chưa nhớ.
- **Phát âm:** `lib/tts.ts` dùng `speechSynthesis`, chọn giọng theo `deck.language`.
- **Chọn giọng đọc** (island `VoiceSettings`): thẻ "Giọng đọc" ở Hồ sơ và nút nhỏ cạnh nút xáo trộn trên màn học (mở dialog). Chọn giọng tiếng Anh có trên thiết bị (nhóm Anh-Mỹ / Anh-Anh, nhãn Nữ / Nam đoán theo tên giọng, lọc theo giới tính), chỉnh tốc độ 0.6–1.3×, nghe thử. Lưu trong localStorage theo thiết bị vì mỗi máy có danh sách giọng khác nhau.
- **Review today:** `review.astro` dùng lại `FlashcardSession` với nguồn thẻ từ `GET /reviews/due`.
- **Nhắc ôn tập:**
  - Badge số thẻ đến hạn ở sidebar, do `AppLayout` render SSR nên cập nhật khi chuyển trang; chưa cần nanostore.
  - Banner nhắc ôn tập trên dashboard.
- **Học tự do:** `?mode=all` học toàn bộ thẻ của deck, bỏ qua lịch và giới hạn từ mới. Được gợi ý khi deck không còn thẻ để học.
- **Tiến độ cơ bản (bắt buộc theo đề tài):**
  - Mỗi thẻ deck (grid ở `decks/index.astro`) và trang chi tiết deck có thanh tiến độ và số từ chưa học / chưa nhớ / đã nhớ, lấy từ trường `progress` của API.
  - `CardTable` có cột trạng thái theo từng từ (badge Chưa học / Chưa nhớ / Đã nhớ).
  - `dashboard.astro` hiện các ô số liệu render SSR từ `GET /stats/overview`: số từ đã học, đã nhớ, tỉ lệ nhớ đúng, streak.
- **Test:** E2E bằng Playwright cho cả phiên học.

**Hoàn thành khi:**

- Học xong một deck thì thẻ biến mất khỏi Review today.
- Số liệu tiến độ trên deck và dashboard thay đổi đúng.

Sau đó **deploy production**.

## F6 — AI sinh nội dung ✅

- **Nút "Điền bằng AI"** cạnh nhãn ô "Từ" trong `CardFormDialog`: gửi từ và ngôn ngữ của bộ từ (`en` / `en-GB`), điền nghĩa, phiên âm, loại từ, ví dụ vào các ô để người dùng sửa rồi mới lưu. Toast báo số lượt AI còn lại.
- **Trang `/decks/from-text` + island `TextToDeck`** (lối vào: nút "Tạo bằng AI" ở trang Bộ từ vựng):
  - Dán văn bản (tối đa 5.000 ký tự, có bộ đếm) và chọn trình độ (mặc định trình độ trong hồ sơ).
  - Xem trước: sửa tên bộ từ, tick chọn / bỏ chọn từng từ, sửa từ, loại từ, nghĩa, phiên âm, ví dụ.
  - Lưu: tạo deck rồi thêm các thẻ đã chọn, chuyển sang trang bộ từ.
- **Trạng thái:** nút hiện đang tải (AI mất vài giây), lỗi hiển thị theo mã (`ai_unavailable`, `ai_quota_exceeded`, `ai_failed`), số lượt còn lại lấy từ `GET /v1/ai/quota`.
- **Test:** E2E `e2e/ai.spec.ts` gọi Gemini thật (cần `LLM_API_KEY` trong `memora-api/.dev.vars`); văn bản cố định nên các lần sau trúng cache.

## F7 — Adaptive SRS — không làm (chốt SM-2)

- Không làm: lịch ôn dùng SM-2, độ khó của từ (F17) thay cho phần thích ứng. Không có việc frontend riêng.

## F9 — Dashboard nâng cao ✅

Các ô số liệu cơ bản đã làm ở F5. F9 thêm:

- **`ProgressCharts`** (`client:visible`, trên dashboard khi đã có lượt ôn), vẽ bằng SVG / HTML thuần, không thêm thư viện:
  - Bộ lọc 7 / 30 / 90 ngày (một hàng phía trên, áp dụng cho mọi biểu đồ; đang tải thì giữ biểu đồ cũ, làm mờ).
  - **Lượt ôn mỗi ngày:** cột chồng Đã nhớ (xanh `primary`) / Chưa nhớ (cam `warning`), có chú thích, tooltip theo cột.
  - **Tỉ lệ nhớ đúng mỗi ngày:** đường, chỉ các ngày có ôn, nhãn giá trị mới nhất, crosshair + tooltip.
  - **Đường cong quên:** cột ngang theo khoảng thời gian từ lần ôn trước, kèm % và số lượt (đọc được trên mobile).
  - **Bảng số liệu** ("Xem bảng số liệu") cho mọi giá trị trong biểu đồ.
  - Màu theo skill dataviz: cặp xanh / cam đã chạy script kiểm tra (độ tương phản, phân biệt được với người mù màu). Cặp xanh lá / vàng của badge trạng thái không đạt nên không dùng cho biểu đồ.
- **Khả năng nhớ (%)**: `RecallMeter` (thanh đo + %, màu xanh ≥ 70%, cam 40–70%, đỏ < 40%) dưới badge trạng thái trong `CardTable` và ở đầu thẻ trên màn học (trước khi chấm).

## F11 — Chế độ thi trắc nghiệm ✅

- **Trang `decks/[id]/quiz.astro` + island `QuizSession`:**
  - Chọn số câu (10 / 20) và chiều hỏi (từ → nghĩa, nghĩa → từ). Dữ liệu lấy từ `GET /decks/:id/quiz`.
  - Mỗi câu có 4 đáp án. Chọn xong hiện ngay đúng / sai (tô xanh / đỏ, kèm đáp án đúng), rồi bấm tiếp.
  - Phím tắt: 1–4 để chọn đáp án, Enter để sang câu tiếp.
  - Nút phát âm cho từ đang hỏi (dùng lại `lib/tts.ts`).
- **Ghi kết quả:**
  - Mỗi câu gửi `POST /reviews` với `source: 'quiz'`, đo `responseMs` từ lúc hiện câu hỏi, kèm `clientReviewId`.
  - Nhờ vậy tiến độ và lịch ôn cập nhật giống khi học flashcard.
- **Màn kết quả:** điểm (x/y, %), danh sách câu sai kèm đáp án đúng, nút "Làm lại các câu sai" và "Học lại bằng flashcard".
- **Lối vào:** nút "Kiểm tra" trên trang chi tiết deck, cạnh nút "Học". Deck có dưới 2 thẻ thì khóa nút và giải thích lý do.
- **Test:** E2E một bài trắc nghiệm ngắn (chọn đáp án, xem kết quả, tiến độ deck thay đổi).

## F12 — Thư viện bộ từ mẫu ✅

- **Menu:** mục "Thư viện" trên sidebar.
- **`/library`:**
  - Lọc theo trình độ A1–C2 (query `?level=`). Xem "Tất cả" thì nhóm theo trình độ, trình độ của người dùng xếp lên đầu.
  - Mỗi bộ hiện 4 từ mẫu, nút "Thêm" và "Xem trước". Bộ đã thêm thì hiện "Đã thêm" kèm nút "Học".
- **`/library/[id]`:** xem toàn bộ từ (từ, IPA, loại từ, nghĩa, ví dụ) trước khi thêm.
- **`AddLibraryDeckButton`:** sao chép bộ từ, hiện toast, rồi chuyển sang deck vừa tạo bằng `navigate()` của ClientRouter.
- **Lối vào khác:**
  - Trang Bộ từ vựng: nút "Thư viện có sẵn", và nút "Chọn từ thư viện" khi chưa có bộ nào.
  - Dashboard: mục "Gợi ý cho trình độ …" (tối đa 3 bộ chưa thêm, theo `user.level`, mặc định A1) khi người học có dưới 5 bộ từ.
- **Test:** E2E thêm bộ A2 từ thư viện → mở deck → học được ngay → thư viện hiện "Đã thêm".

## F13 — Khảo sát ban đầu (onboarding) ✅

- **Chuyển hướng:** `user.needsOnboarding` thì middleware đưa mọi trang cần đăng nhập về `/onboarding?next=…` (`onboardingRedirect()` trong `src/lib/onboarding.ts`). Trang public không bị ảnh hưởng.
- **`/onboarding` + island `OnboardingSurvey`:** 5 bước có thanh tiến độ, lựa chọn dạng thẻ (input radio / checkbox thật, dùng bàn phím được):
  1. Nhóm tuổi: trẻ em / thiếu niên / người lớn (F15).
  2. Trình độ hiện tại, kèm mô tả "làm được gì" của từng bậc, và nút "Không chắc? Làm bài kiểm tra trình độ" (F14).
  3. Mục đích học (chọn nhiều) và trình độ muốn đạt (không thấp hơn trình độ hiện tại).
  4. Chủ đề quan tâm (chọn nhiều).
  5. Số phút mỗi ngày → số từ mới mỗi ngày.
- **Kết thúc:** hiện 3 bộ từ gợi ý (`GET /v1/library/recommended`) với nút "Thêm & học", rồi về `next`.
- **Bỏ qua:** chỉ có ở lần đầu. Làm lại từ trang Hồ sơ (thẻ "Mục tiêu học tập") thì câu trả lời cũ được điền sẵn và có nút "Hủy".
- **Dashboard:** mục "Gợi ý cho bạn" dùng `/v1/library/recommended` thay cho lọc theo trình độ.
- **Nhãn tiếng Việt** của mã mục tiêu / chủ đề nằm ở `src/lib/onboarding.ts`, mã phải khớp API.
- **Test:** unit test `onboardingRedirect`; E2E làm lại khảo sát từ Hồ sơ.

## F14 — Kiểm tra trình độ ✅

- **Island `PlacementTest`**, dùng ở hai nơi:
  - Nhúng trong bước "Trình độ" của khảo sát ban đầu, để không mất các câu đã trả lời. Làm xong bấm "Dùng trình độ X" thì điền vào khảo sát rồi sang bước tiếp; "Tự chọn trình độ" thì quay lại.
  - Trang `/placement-test?next=` (link "Kiểm tra trình độ" trên trang Hồ sơ). Làm xong bấm "Lưu vào hồ sơ" (`PATCH /me`).
  - Trang này không bị middleware chuyển về khảo sát (`PLACEMENT_PATH` trong `src/lib/onboarding.ts`).
- **Làm bài:**
  - Mỗi câu là một từ + 4 nghĩa. Không báo đúng / sai từng câu.
  - Nút "Tôi không biết" (phím 0); phím 1–4 để chọn đáp án.
  - Client không biết đáp án, chỉ biết các câu "Tôi không biết". Khi số câu này đủ để chắc chắn một trình độ không đạt, bài dừng và gửi đi luôn: các trình độ cao hơn không còn ảnh hưởng tới kết quả.
- **Kết quả:** trình độ, tên gọi, mô tả "làm được gì" và thanh điểm của từng trình độ đã làm.
- **Test:** E2E `e2e/levels.spec.ts` (dừng sớm sau 3 câu "Tôi không biết" → A1; mở bài kiểm tra từ khảo sát).

## F15 — Phân loại theo lứa tuổi và cấp độ ✅

- **Khảo sát:** thêm bước nhóm tuổi (`AGE_GROUP_LABELS` trong `src/lib/onboarding.ts`, mã khớp `AGE_GROUPS` của API). Trang Hồ sơ hiện nhóm tuổi trong thẻ "Mục tiêu học tập".
- **Thư viện:** thêm hàng lọc "Mọi lứa tuổi / Trẻ em / Thiếu niên / Người lớn" (`?age=`), kết hợp được với lọc trình độ (`?level=A1&age=kids`). Nhóm tuổi trong hồ sơ có chấm đánh dấu. Lọc ra rỗng thì hiện thông báo.
- **Từ trong deck** (`CardTable`), khi đã có từ được AI chấm:
  - Lọc theo trình độ của từ (`wordLevel`).
  - Sắp xếp: thứ tự thêm, dễ → khó, khó → dễ, A → Z. Từ chưa chấm luôn nằm cuối.
- **Test:** E2E lọc thư viện theo lứa tuổi và giữ bộ lọc khi đổi trình độ; sắp xếp từ theo độ khó.

## F16 — Gói Premium, dùng thử và thanh toán VNPay ✅

- **Quyền:** `user.isPremium`, `user.trialSecondsLeft` (từ `/me`); `hasPremiumAccess()` (`src/lib/types.ts`) và `planState()` (`premium` \| `trial` \| `free`, `src/lib/plan.ts`).
- **Khóa tính năng ở SSR:** hết dùng thử và chưa mua thì `PremiumGate.astro` thay cho nội dung, kèm nút "Nâng cấp". Áp dụng cho:
  - trang trắc nghiệm;
  - `/decks/from-text`;
  - biểu đồ trên dashboard.
- **Khóa tính năng khi gọi API:** gặp lỗi 402 (`premium_required`, `free_deck_limit`; vd hết dùng thử giữa chừng, thêm bộ từ thư viện, nút AI trong `CardFormDialog`), `notifyError()` (`src/lib/errors.ts`) hiện toast kèm nút "Xem gói Premium". Mọi chỗ báo lỗi API bằng toast dùng hàm này.
- **Dùng thử:**
  - Island `TrialBanner` ở đầu `main` của `AppLayout`, chỉ hiện khi đang dùng thử. Đếm ngược `mm:ss`; đồng hồ chỉ chạy khi tab đang hiện.
  - Gửi `POST /v1/me/trial/heartbeat` khi mở trang và mỗi 30 giây, lấy số giây còn lại từ server làm chuẩn.
  - Hết giờ thì banner đổi sang lời nhắc nâng cấp.
- **Lối vào nâng cấp** (khi chưa có Premium):
  - Thẻ "Nâng cấp Premium" cuối sidebar.
  - Nút "Premium" trên thanh trên ở mobile (thanh tab dưới đáy giữ 5 mục).
  - Thẻ "Gói của bạn" trên trang Hồ sơ.
  - Dòng "Gói miễn phí: đã dùng x/3 bộ từ" trên trang Bộ từ vựng.
- **`/pricing`:**
  - Trạng thái gói hiện tại.
  - So sánh Miễn phí / Premium (`PREMIUM_FEATURES`).
  - Nút thanh toán (`CheckoutButton`: `POST /v1/billing/checkout` rồi `window.location.assign(paymentUrl)` sang VNPay). Đã có Premium thì nút là "Gia hạn thêm 30 ngày".
  - Lịch sử thanh toán. Không hiện ghi chú sandbox / thẻ test cho người dùng (xem trạng thái sandbox ở `/admin/system`; thẻ test ở `docs/deploy.md` của API).
  - Chưa cấu hình VNPay (`paymentEnabled = false`) thì khóa nút.
- **Landing page:** mục "Bảng giá" (`#bang-gia`, `components/landing/Pricing.astro`), nhãn Premium trên các thẻ tính năng, câu hỏi về giá / thanh toán trong Hỏi đáp. Phần "Khoa học" mô tả SM-2 + độ khó AI (không còn HLR). Giá / dùng thử / giới hạn lấy từ cấu hình do admin chỉnh (`getPublicSettings()`, F18). E2E `e2e/landing.spec.ts`.
- **`/billing/return`:** VNPay đưa người dùng quay về đây.
  - SSR gọi `GET /v1/billing/vnpay/return` với nguyên query để API kiểm tra chữ ký và xác nhận đơn.
  - Sau đó cập nhật `Astro.locals.user`, để layout hiện đúng gói ngay trong lần render này.
  - Hiển thị: thành công (Premium đến ngày …), thất bại (giải thích theo mã phản hồi VNPay, vd `24` = đã hủy), hoặc không tìm thấy giao dịch.
- **Test:**
  - Unit: `test/plan.test.ts`.
  - E2E `e2e/levels.spec.ts`: trang Premium của tài khoản demo (Premium 1 năm); link quay về không hợp lệ.
  - Luồng thanh toán thật cần tài khoản VNPay sandbox nên kiểm tra tay.

## F17 — Độ khó của từ ✅

- **`DifficultyBadge`** (`src/components/deck/DifficultyBadge.tsx`) dưới từ trong `CardTable`:
  - Nhãn trình độ CEFR của từ (màu `LEVEL_BADGE`).
  - Nhãn độ khó "Dễ / Vừa / Khó + điểm" (1–3 / 4–6 / 7–10; xanh lá / xanh / cam).
  - Tooltip ghi rõ là AI ước tính.
- **Từ vừa thêm:** chưa có nhãn (API chấm nền), nhãn xuất hiện sau khi tải lại trang.
- **Test:** E2E thấy nhãn độ khó và sắp xếp khó → dễ đúng thứ tự.

## F18 — Hệ thống quản trị (admin) ✅

Chia 3 đợt, chi tiết và các quyết định ở mục F18 trong `docs/features.md` của API. Cả ba đợt đã xong.

### Đợt 1 ✅

- **Truy cập:**
  - Trang `/admin/*` dùng `AdminLayout`: sidebar riêng trên desktop; trên mobile là thanh trên kèm menu cuộn ngang.
  - Middleware trả **404** cho người không phải admin (không lộ là có trang này) và không chuyển `/admin` về khảo sát ban đầu.
  - `user.role === 'admin'` thì app thường có link "Quản trị": trong sidebar, và icon khiên trên thanh trên ở mobile.
- **`/admin` (Tổng quan):**
  - 8 ô số liệu: người dùng, người học hoạt động, Premium, doanh thu tháng, lượt / lỗi AI hôm nay, tổng doanh thu, tài khoản bị khóa.
  - Ba biểu đồ theo ngày (đăng ký, người học, doanh thu), chọn 7 / 30 / 90 ngày.
- **`/admin/users`:** tìm theo email / tên; lọc theo gói và trạng thái (bị khóa, chưa xác thực, admin); sắp xếp; phân trang. Mọi thứ nằm trên query string.
- **`/admin/users/[id]`:**
  - Thông tin, gói, hoạt động, bộ từ, thanh toán, khảo sát, kết quả kiểm tra trình độ, nhật ký quản trị.
  - Island `AdminUserActions`: mỗi thao tác một dialog (số ngày / phút, lý do, gõ lại email khi xóa), xong thì tải lại phần SSR. Trang của chính mình không có nút khóa / đổi vai trò / xóa.
- **`/admin/revenue`:**
  - Khoảng 7 / 30 / 90 / 365 ngày, 4 ô tổng hợp, biểu đồ doanh thu, Premium sắp hết hạn.
  - Bảng giao dịch: tìm email / mã đơn, lọc ngày và trạng thái, phân trang.
  - Nút "Xuất CSV" là link thật tới `/api/v1/admin/payments/export` (`data-astro-reload`, không prefetch).
- **Biểu đồ** `components/admin/BarChart.astro`:
  - Render ở SSR bằng HTML/CSS, không cần island. Một chuỗi số liệu, một trục.
  - Theo skill dataviz: cột ≤ 24px bo 4px, khe 2px, lưới mờ.
  - Tooltip khi hover / focus từng cột, nằm trên đỉnh cột và không vượt khỏi vùng vẽ; có bảng số liệu.
- **Lỗi mới:** `forbidden`, `account_locked` (cả `/login?error=account_locked` sau đăng nhập Google), `cannot_modify_self`, `cannot_modify_owner`, `confirmation_mismatch`.
- **Test:** E2E `e2e/admin.spec.ts`:
  - Người không phải admin nhận 404.
  - Tổng quan → tìm user → đặt thời gian dùng thử → thấy toast và dòng nhật ký.
  - Trang của chính admin không có nút khóa.
  - Doanh thu: lọc giao dịch, tải CSV.
  - Mobile không tràn ngang.
  - Đăng nhập admin bằng `login(page, ADMIN)` trong `e2e/helpers.ts`.

### Đợt 2 — Nội dung ✅

- **Menu `AdminLayout`** chia nhóm: (chung) Tổng quan, Người dùng, Doanh thu · **Nội dung**: Thư viện bộ từ, Độ khó từ vựng, Kết quả AI · **Hệ thống**: Cấu hình, Log AI, Trạng thái, Nhật ký quản trị. Mobile: một hàng cuộn ngang.
- **`/admin/library`:** danh sách cả bộ ẩn (trình độ, số từ, số người thêm, trạng thái), lọc trình độ / trạng thái, sắp xếp theo số người thêm, tìm kiếm. Nút "Tạo bộ từ" (`AdminLibraryDeckForm`: slug tự sinh từ tên, nhóm tuổi, chủ đề quan tâm, giọng, xuất bản; bộ mới mặc định ẩn) rồi mở trang chi tiết.
- **`/admin/library/[id]`:** thông tin bộ, nút Sửa (cùng form, gồm xuất bản / ẩn) và Xóa (nhắc rằng bản sao của người học vẫn giữ, nên ẩn thay vì xóa nếu chỉ tạm thời). Island `AdminLibraryCards`: tìm, thêm / sửa / xóa từ bằng `CardFormDialog` dùng chung (có "Điền bằng AI") qua prop `saveCard`; mỗi từ có `DifficultyBadge`.
- **`/admin/words`:** phân bố độ khó 1–10 (cột ngang một màu), danh sách từ hay bị quên (90 ngày, ≥ 5 lượt), bảng từ (`AdminWordsTable`): lọc trình độ / nguồn, sắp xếp, sửa tay độ khó + trình độ, "AI chấm lại" (có thể mất tới ~30 giây; Gemini quá thời gian thì báo chưa chấm được).
- **`/admin/ai-cache`:** kết quả AI đã lưu, lọc tác vụ, tìm trong nội dung, tóm tắt (từ — nghĩa; tên bộ — số từ), xem JSON, xóa (`AdminConfirmAction`: nút + hộp xác nhận + gọi API + tải lại, dùng lại được cho thao tác xóa khác).
- **Tổng quan** có thêm phân bố trình độ theo lần kiểm tra gần nhất của mỗi người.

### Đợt 3 — Hệ thống ✅

- **`/admin/settings`** (`AdminSettingsForm`): giá / số ngày Premium, thời gian dùng thử, giới hạn bộ từ miễn phí, bật AI + quota + đơn giá token, banner thông báo. Chỉ gửi giá trị đã đổi; lỗi từng ô hiện theo `fields`. Trang này xóa cache cấu hình công khai của frontend mỗi lần render.
- **Cấu hình công khai thay cho hằng số:** `getPublicSettings()` (`src/lib/settings.ts`, gọi `GET /v1/settings/public` từ server, cache 60 giây, lỗi thì dùng mặc định). Landing (Hero, Bảng giá, Hỏi đáp, CTA), `PremiumGate`, trang Hồ sơ, trang Bộ từ dùng giá trị này; `priceLabel()` (`lib/plan.ts`) định dạng "99.000đ / 30 ngày". Các hằng số `PREMIUM_PRICE_LABEL`, `FREE_DECK_LIMIT`, `TRIAL_MINUTES` đã bỏ.
- **Banner thông báo** (`AnnouncementBanner.astro`): đầu `main` của `AppLayout` và dưới header của landing; xanh (thông tin) hoặc cam (cảnh báo).
- **`/admin/ai-logs`:** bảng tổng hợp theo tác vụ (24 giờ / 7 / 30 ngày: lượt gọi, có sẵn, lỗi, token, độ trễ trung bình, chi phí ước tính nếu đã đặt đơn giá) và log từng lượt (lọc tác vụ / kết quả, lỗi hiện nguyên văn, link tới người dùng).
- **`/admin/system`:** DB, biến bắt buộc, Gemini / Resend / Google / VNPay (đã cấu hình hay chưa, sandbox), URL frontend, admin mặc định, số dòng ước tính các bảng.
- **`/admin/audit`:** toàn bộ nhật ký, lọc theo loại đối tượng, link tới đối tượng (user, bộ thư viện, từ, cấu hình), hiện dữ liệu trước / sau.
- **Test:**
  - Unit `test/plan.test.ts`: `priceLabel`.
  - E2E `e2e/admin-content.spec.ts`: tạo bộ ẩn → thêm từ → xuất bản → người học tìm thấy → xóa; đổi giá thì landing hiện giá mới (rồi khôi phục); bật banner thì dashboard hiện (rồi tắt), có dòng "Đổi cấu hình" trong nhật ký; sửa tay độ khó rồi AI chấm lại (Gemini thật, chấp nhận cả trường hợp quá thời gian); các trang hệ thống hiển thị.

## F10 — Hoàn thiện

**Đã xong phần mobile:** thanh tab dưới đáy, 1rem = 14px dưới `md`, rà toàn bộ trang ở 390px, vuốt thẻ trên màn học, ẩn gợi ý phím tắt trên màn hình cảm ứng (E2E `e2e/mobile.spec.ts`). Còn lại: CSP, custom domain, kiểm tra Service Binding production.

- **Responsive:** tối ưu cho mobile / tablet; màn học hỗ trợ vuốt. ✅
- **Giảm JS:** island nào không cần tải ngay thì đổi sang `client:visible` / `client:idle`.
- **Bảo mật:** thêm header CSP.
- **Deploy:** gắn custom domain; kiểm tra Service Binding trên production; toàn bộ E2E phải xanh mới được deploy.

---

## Lịch (phần Frontend)

| Tuần          | Chức năng  | Frontend                                                  | QA                                           |
| ------------- | ---------- | --------------------------------------------------------- | -------------------------------------------- |
| 26/09 – 04/10 | F0, F1, F2 | Scaffold, layout, proxy, auth UI, hồ sơ                   | Test luồng đăng nhập                         |
| 05/10 – 11/10 | F3, F4     | Grid deck, `CardTable`, import                            | Test CRUD trên UI                            |
| 12/10 – 18/10 | F5         | `FlashcardSession`, Review today, TTS, **tiến độ cơ bản** | E2E Playwright; **mời người dùng thử 18/10** |
| 19/10 – 25/10 | F6         | UI autofill, text-to-deck                                 | Test các trạng thái lỗi / hết quota          |
| 26/10 – 01/11 | F11        | `QuizSession`, màn kết quả trắc nghiệm                    | E2E trắc nghiệm                              |
| 02/11 – 08/11 | F9         | Biểu đồ tiến độ, "khả năng nhớ"                           | Đối chiếu số liệu                            |
| 09/11 – 15/11 | F10        | Responsive, giảm JS, deploy                               | Test tổng thể                                |
