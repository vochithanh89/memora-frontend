# Memora Frontend — Lộ trình chức năng

Các chức năng F0–F13 được dùng chung mã với repo `memora-api` (`docs/features.md`). File này chỉ ghi phần **Frontend** của từng chức năng.
Cấu trúc thư mục và các quyết định kỹ thuật xem ở [architecture.md](architecture.md).

**Trạng thái:** tiêu đề có ✅ là chức năng đã làm xong (code, test, tài liệu). Chưa có ✅ là chưa làm hoặc đang làm dở.

## Thứ tự

```
F0 Nền tảng ─► F1 Auth ─► F2 Hồ sơ ─► F3 Deck ─► F4 Card ─► F5 Học + Review today + Tiến độ cơ bản ─► F6 AI ─► F11 Trắc nghiệm ─► F9 Dashboard nâng cao ─► F10 Hoàn thiện
```

- **F5 lên production ngày 18/10** để người dùng thử bắt đầu học thật, lấy dữ liệu cho mô hình HLR phía API.
- **Tiến độ cơ bản nằm trong F5** vì "theo dõi tiến độ" là yêu cầu bắt buộc của đề tài; F9 chỉ còn phần biểu đồ nâng cao.
- **Khi trễ lịch:** ưu tiên phần bắt buộc (F1–F5), sau đó mới tới phần mở rộng (F11, F9). F6 (AI) là phần cắt đầu tiên.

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

## F7 — Adaptive SRS

- Không có việc frontend riêng. Tuần này frontend làm F11 (trắc nghiệm).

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
- **`/onboarding` + island `OnboardingSurvey`:** 4 bước có thanh tiến độ, lựa chọn dạng thẻ (input radio / checkbox thật, dùng bàn phím được):
  1. Trình độ hiện tại, kèm mô tả "làm được gì" của từng bậc.
  2. Mục đích học (chọn nhiều) và trình độ muốn đạt (không thấp hơn trình độ hiện tại).
  3. Chủ đề quan tâm (chọn nhiều).
  4. Số phút mỗi ngày → số từ mới mỗi ngày.
- **Kết thúc:** hiện 3 bộ từ gợi ý (`GET /v1/library/recommended`) với nút "Thêm & học", rồi về `next`.
- **Bỏ qua:** chỉ có ở lần đầu. Làm lại từ trang Hồ sơ (thẻ "Mục tiêu học tập") thì câu trả lời cũ được điền sẵn và có nút "Hủy".
- **Dashboard:** mục "Gợi ý cho bạn" dùng `/v1/library/recommended` thay cho lọc theo trình độ.
- **Nhãn tiếng Việt** của mã mục tiêu / chủ đề nằm ở `src/lib/onboarding.ts`, mã phải khớp API.
- **Test:** unit test `onboardingRedirect`; E2E làm lại khảo sát từ Hồ sơ.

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
