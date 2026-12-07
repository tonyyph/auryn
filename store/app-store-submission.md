# Auryn — hồ sơ chuẩn bị submit App Store

File này gom mọi thông tin App Store Connect sẽ hỏi khi submit bản 1.0.0.

| Ký hiệu | Ý nghĩa |
|---|---|
| ✅ | Đã điền sẵn từ code/cấu hình của app. Chỉ cần kiểm lại. |
| ✍️ | Bản nháp đề xuất. Sửa thoải mái. |
| ⟨…⟩ | Bạn phải tự điền. Tôi không có thông tin này hoặc đây là quyết định của bạn. |

Sửa xong các ô chữ (tên, phụ đề, mô tả, từ khoá…), chạy:

```bash
node store/check-metadata.mjs      # kiểm giới hạn ký tự/byte của Apple cho từng ô
```

- **Nguồn quy định Apple** (kiểm tra ngày 2026-10-22):
  - [App information](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information)
  - [Platform version information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information)
  - [Age ratings](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions)
  - [Screenshot](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications) / [App Preview](https://developer.apple.com/help/app-store-connect/reference/app-information/app-preview-specifications) specifications
  - [Accessibility Nutrition Labels](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels)
- **Ngôn ngữ listing:** en-US (chính) và vi.

---

## 1. Tài khoản và tạo app

| Mục | Giá trị | |
|---|---|---|
| Apple ID dùng để submit | `ynotechcially@gmail.com` (lấy từ `eas.json` → `submit.production.ios.appleId`) | ✅ kiểm lại |
| Team / tài khoản Developer | ⟨tên team, Team ID 10 ký tự⟩ | ⟨…⟩ |
| Expo owner / EAS project | `cuongphan2` · `1800b42f-aeb0-4e08-8240-d191a5833cad` | ✅ |
| Bundle ID | `com.auryn.numbers`. **Không đổi được sau khi upload build đầu tiên.** | ✅ |
| SKU | ⟨vd. `auryn-ios-001`⟩. Gồm chữ, số, `-`, `.`, `_`; không bắt đầu bằng ký tự đặc biệt; không đổi được. | ⟨…⟩ |
| Ngôn ngữ chính | English (U.S.) | ✍️ |
| App Store Connect App ID (`ascAppId`) | ⟨dãy số, có sau khi tạo app trong App Store Connect⟩. Thêm vào `eas.json` → `submit.production.ios.ascAppId`, để `eas submit` không phải hỏi. | ⟨…⟩ |
| Nền tảng | iOS. Bản này chạy cả iPhone và iPad vì `supportsTablet: true`, nên phải có screenshot iPad 13". | ✅ |

## 2. App Information (chung cho mọi phiên bản)

### Tên app (2–30 ký tự)

Tên phải là duy nhất trên App Store. Tôi **chưa kiểm** "Auryn" còn trống không; App Store Connect sẽ báo khi bạn tạo app. Nếu trùng, dùng phương án kèm hậu tố.

<!-- field: name.en-US | max 30 chars | min 2 -->
```text
Auryn: 2048 Aurora Puzzle
```

<!-- field: name.vi | max 30 chars | min 2 -->
```text
Auryn: 2048 Aurora Puzzle
```

### Phụ đề (≤ 30 ký tự)

<!-- field: subtitle.en-US | max 30 chars -->
```text
Merge tiles. Daily challenge.
```

<!-- field: subtitle.vi | max 30 chars -->
```text
Ghép số · Thử thách mỗi ngày
```

### Danh mục

| Mục | Đề xuất | |
|---|---|---|
| Primary category | **Games** · subcategory **Puzzle** (+ **Casual** nếu muốn chọn 2) | ✍️ |
| Secondary category | ⟨tuỳ chọn, vd. Entertainment, hoặc để trống⟩ | ⟨…⟩ |

### Các mục còn lại

| Mục | Câu trả lời | |
|---|---|---|
| Content Rights | **No**: app không chứa, hiển thị hay truy cập nội dung bên thứ ba. Font Rowdies/Manrope dùng giấy phép SIL OFL; icon giao diện lấy từ bộ Kenney Game Icons (CC0, `assets/icons/LICENSE-kenney.txt`). Âm thanh và hình nền do repo tự sinh (`tools/generate-*.mjs`). | ✅ |
| Privacy Policy URL (**bắt buộc**) | English: `https://auryn-app.vercel.app/privacy`. Tiếng Việt: `https://auryn-app.vercel.app/vi/privacy`. Nội dung theo **Phụ lục A**; mã nguồn ở `~/auryn-site` (Vercel, team DeepOcean, project `auryn-app`). | ✅ |
| User Privacy Choices URL | Để trống. Chỉ có dữ liệu chẩn đoán không gắn với người dùng (mục 4), và app không có tuỳ chọn tắt. | ✅ |
| License Agreement | Dùng EULA chuẩn của Apple. | ✍️ |
| EU Digital Services Act: trader status | ⟨Trader / Non-trader⟩. Bắt buộc khai nếu phát hành ở EU. Nếu chọn **Trader**, Apple **hiển thị công khai** địa chỉ, email và số điện thoại của bạn trên trang app ở EU. Nếu không muốn, bỏ các nước EU khỏi phần Availability (mục 5). | ⟨…⟩ |
| Regulated Medical Device | Không. | ✅ |

## 3. Age Rating: bảng câu hỏi

Mọi câu đều trả lời theo code hiện tại. Kết quả dự kiến: **4+**.

| Nhóm | Câu hỏi | Trả lời |
|---|---|---|
| In-App Controls | Parental controls · Age assurance | No · No |
| Capabilities | Unrestricted web access | **No**: app không có trình duyệt hay WebView mở web tự do (chỉ gửi báo lỗi lên Expo Observe, xem mục 4). |
| | User-generated content · Social media · Messaging/chat | No · No · No |
| | Advertising | **No**: không có SDK quảng cáo. |
| Mature Themes | Profanity · Horror · Alcohol/tobacco/drugs | None · None · None |
| Medical or Wellness | Medical info · Health/wellness topics | None · None |
| Sexuality or Nudity | Tất cả các mục | None |
| Violence | Cartoon/realistic violence · Guns | None · None |
| Chance-Based Activities | Gambling · Simulated gambling | No · None |
| | Contests | **None**: chỉ có kỷ lục cá nhân, không có giải thưởng. |
| | Loot boxes | No |
| Made for Kids | Không chọn Kids Category. Đây là game cho mọi lứa tuổi, không nhắm riêng trẻ em. | ✍️ |

## 4. App Privacy ("nutrition label")

| Câu hỏi | Trả lời | Căn cứ |
|---|---|---|
**Cập nhật 2026-12-07.** Từ commit `74a19ec`, app gửi báo lỗi và chỉ số khởi động lên **Expo Observe** (`expo-observe`, `src/services/observe.ts`). Đây là SDK bên thứ ba, nên "Data Not Collected" không còn đúng.

Căn cứ:
- Apple: "identify all of the data you or your third-party partners collect"; crash tự động không thoả điều kiện optional disclosure. Nguồn: https://developer.apple.com/app-store/app-privacy-details/
- Expo: https://docs.expo.dev/eas/observe/reference/store-privacy-declarations.md

| Câu hỏi | Trả lời | Căn cứ |
|---|---|---|
| Do you or your third-party partners collect data from this app? | **Yes, we collect data from this app** | Expo Observe gửi lỗi JS chưa xử lý, crash native, lỗi do app tự báo (`reportError`) và chỉ số TTR/TTI/thời gian khởi động. Mỗi lần gửi kèm thêm: một client ID ngẫu nhiên theo lượt cài, session ID, model máy, phiên bản OS, ngôn ngữ máy, phiên bản app, và địa chỉ IP (ở tầng mạng). Dữ liệu ván chơi, kỷ lục và cài đặt vẫn chỉ lưu trên máy (AsyncStorage). |
| **Diagnostics → Crash Data** | App Functionality · Not linked · No tracking | Crash native và lỗi JS |
| **Diagnostics → Performance Data** | App Functionality · Not linked · No tracking | TTR, TTI, thời gian khởi động |
| **Diagnostics → Other Diagnostic Data** | App Functionality · Not linked · No tracking | Thông tin thiết bị và app đi kèm mỗi bản ghi |
| **Identifiers → Device ID** | App Functionality, Analytics · Not linked · No tracking | Client ID ngẫu nhiên theo lượt cài, không phải IDFA/IDFV. Privacy manifest của `expo-observe` khai mục này |
| **Location → Coarse Location** | Analytics · Not linked · No tracking | Expo khuyến nghị khai vì vị trí ước từ IP; manifest của package **không** khai mục này |
| Product Interaction | **Không khai** | App không dùng navigation integration hay `logEvent` (đã grep `src/`) |
| Tracking | No | Không ghép với dữ liệu bên thứ ba cho quảng cáo. Expo nói không dùng dữ liệu Observe cho quảng cáo và không chia sẻ với data broker |
| Game Center | Không khai | Apple: "You are not responsible for disclosing data collected by Apple." Game Center là tuỳ chọn; app chỉ gửi điểm lên leaderboard `auryn.best` / `auryn.daily` qua framework của Apple |
| Microphone | Không xin quyền | `app.json`: `microphonePermission: false`; Android chặn `RECORD_AUDIO`. |

Privacy manifest trong app: `expo-observe` có sẵn `PrivacyInfo.xcprivacy` (Crash, Performance, Other Diagnostic, Device ID, Product Interaction), được gộp vào app khi build. Coarse Location chỉ cần khai trong App Store Connect.

**Lưu ý:** nếu sau này bật navigation integration, `logEvent`, network trace, hoặc thêm analytics/iCloud, phải khai lại mục này.

## 5. Giá và phát hành

| Mục | Giá trị | |
|---|---|---|
| Giá | **Free**. Không có In-App Purchase hay subscription. | ✅ |
| Availability | ⟨Tất cả quốc gia / bỏ EU nếu không khai DSA / danh sách riêng⟩ | ⟨…⟩ |
| Pre-order | Không | ✍️ |
| Version release | **Manual release**: Apple duyệt xong, bạn tự bấm phát hành. | ✍️ |
| Phased release | Không áp dụng cho bản 1.0 (chỉ dùng cho bản cập nhật). | ✅ |

## 6. Version 1.0.0: nội dung listing

| Mục | Giá trị | |
|---|---|---|
| Version | `1.0.0` (`app.json`). Build number do EAS tự tăng (`appVersionSource: remote`, `autoIncrement`). | ✅ |
| Copyright | ⟨vd. `2026 Phan Cuong` hoặc tên công ty⟩ | ⟨…⟩ |
| Support URL (**bắt buộc**) | English: `https://auryn-app.vercel.app/support`. Tiếng Việt: `https://auryn-app.vercel.app/vi/support`. Trang có email liên hệ `ynotechcially@gmail.com` và FAQ. | ✅ |
| Marketing URL | English: `https://auryn-app.vercel.app`. Tiếng Việt: `https://auryn-app.vercel.app/vi`. | ✅ |
| What's New | Không cần cho bản đầu tiên. | ✅ |

### Promotional Text (≤ 170 ký tự, sửa bất cứ lúc nào, không cần duyệt lại)

<!-- field: promo.en-US | max 170 chars -->
```text
Swipe, merge and chase 2048 under a living aurora. Take back your last move, pick up right where you left off, and keep climbing past 2048.
```

<!-- field: promo.vi | max 170 chars -->
```text
Vuốt, ghép và săn ô 2048 dưới bầu trời cực quang. Đi lại nước vừa rồi, mở app là chơi tiếp, và leo cao hơn cả 2048.
```

### Keywords (≤ 100 **byte** UTF-8, phân tách bằng dấu phẩy, mỗi từ > 2 ký tự)

- Không lặp lại các từ đã có trong tên và phụ đề, vì Apple đã tự lập chỉ mục chúng.
- Không dấu cách sau dấu phẩy.
- Tiếng Việt có dấu tốn 2–3 byte mỗi ký tự.

<!-- field: keywords.en-US | max 100 bytes -->
```text
number,brain,logic,math,classic,grid,slide,combo,streak,offline,casual,relax,leaderboard,swipe
```

<!-- field: keywords.vi | max 100 bytes -->
```text
câu đố,giải đố,trí tuệ,luyện não,toán,ô số,trò chơi,offline,cổ điển
```

### Description (≤ 4000 ký tự, chữ thường, không HTML)

<!-- field: description.en-US | max 4000 chars -->
```text
Merge into the light.

Auryn is the classic 2048 number puzzle, rebuilt as a tactile arcade under a living aurora. Swipe, watch matching tiles crash together, and climb toward 2048 — then keep going.

HOW IT PLAYS
• Swipe in any direction and every tile slides as far as it can.
• Two equal tiles merge into one, doubled. That's your score.
• A new tile appears after every move. Fill the board and the run is over.

DAILY CHALLENGE
• One board a day, the same for everyone, with the same new tiles. One run, no undo.
• Keep a day streak going and share your result as a picture or a colour grid.
• Three daily missions, fresh every midnight.

THE AURORA METER
• Big merges charge the meter. When it's full, light up any tile and clear it from the board.
• A locked board with a full meter isn't over yet.

WHAT MAKES IT FEEL GOOD
• Keycap tiles in aurora colours, with a glow for the big ones.
• Combo callouts when one swipe lands several merges, and a shout-out when you make a new biggest tile.
• A tile ladder that shows what you've built and what's next.
• Crisp sound effects and haptics, each with its own switch.

PLAY YOUR WAY
• Undo: take back your last move — one step back, when you need it.
• Hit 2048, celebrate, then keep climbing on the same board.
• Your run saves itself. Close the app and pick up exactly where you left off.
• Records: best score, top tile, runs finished, runs that hit 2048 and total moves.
• Game Center leaderboards for your best score and today's challenge.
• Optional on-screen arrow pad and a reduced-motion setting.
• English and Vietnamese.

NO STRINGS
No account needed (Game Center is optional), no ads, no in-app purchases, and it plays offline. Your games stay on your device.
```

<!-- field: description.vi | max 4000 chars -->
```text
Chạm vào ánh sáng.

Auryn là trò ghép số 2048 kinh điển, được làm lại thành một trò arcade có cảm giác chạm thật dưới bầu trời cực quang. Vuốt, nhìn các ô cùng số va vào nhau rồi gộp lại, leo dần tới 2048 — và leo tiếp.

CÁCH CHƠI
• Vuốt theo bất kỳ hướng nào, mọi ô trượt hết cỡ theo hướng đó.
• Hai ô cùng số gộp thành một, giá trị gấp đôi. Đó chính là điểm của bạn.
• Sau mỗi nước đi sẽ có một ô mới. Kín bàn là hết ván.

THỬ THÁCH MỖI NGÀY
• Mỗi ngày một bàn cờ, giống nhau cho mọi người, cùng cả ô mới. Một lượt, không đi lại.
• Giữ chuỗi ngày chơi và khoe kết quả bằng ảnh hoặc lưới ô màu.
• Ba nhiệm vụ mỗi ngày, làm mới lúc nửa đêm.

THANH AURORA
• Gộp ô lớn để nạp thanh. Đầy thì thắp sáng một ô bất kỳ để xoá nó khỏi bàn.
• Kín bàn mà thanh còn đầy thì vẫn chưa thua.

VÌ SAO CHƠI ĐÃ TAY
• Ô số như phím bấm mang màu cực quang, ô càng lớn càng rực.
• Hiện COMBO khi một lần vuốt gộp được nhiều cặp, và hô to mỗi khi bạn tạo ra ô lớn nhất mới.
• Thang ô cho thấy bạn đã đạt tới đâu và mục tiêu kế tiếp.
• Âm thanh và rung phản hồi rõ ràng, bật tắt riêng từng thứ.

CHƠI THEO CÁCH CỦA BẠN
• Đi lại: lùi lại nước vừa rồi — một bước, đúng lúc cần.
• Chạm 2048, ăn mừng, rồi leo tiếp trên chính bàn đó.
• Ván chơi tự lưu. Đóng app, mở lại là chơi tiếp đúng chỗ cũ.
• Thành tích: kỷ lục điểm, ô lớn nhất, số ván đã chơi xong, số ván chạm 2048 và tổng số nước đi.
• Bảng xếp hạng Game Center cho kỷ lục và thử thách hôm nay.
• Có bàn phím mũi tên trên màn hình và chế độ giảm chuyển động.
• Tiếng Việt và tiếng Anh.

KHÔNG RÀNG BUỘC
Không cần tài khoản (Game Center là tuỳ chọn), không quảng cáo, không mua trong app, chơi được khi không có mạng. Dữ liệu chơi chỉ nằm trên máy của bạn.
```

## 7. Screenshots và App Preview

Mọi file đã có sẵn. Upload theo đúng locale:

| Slot trong App Store Connect | File | Ghi chú |
|---|---|---|
| iPhone 6.9" (1320×2868) | `~/auryn-store-screenshots/exports/ios/iphone/1320x2868/{en-US,vi}/01…08.png` | Nên upload slot này. |
| iPhone 6.3" (1206×2622) | `…/iphone/1206x2622/{en-US,vi}/` | Apple chỉ bắt buộc slot này nếu không có ảnh 6.9"; bản có sẵn để dùng khi cần. |
| iPad 13" (2064×2752) | `…/ipad/2064x2752/{en-US,vi}/` | **Bắt buộc**, vì app chạy trên iPad. |
| App Preview iPhone | `~/auryn-store-previews/exports/{en-US,vi}/auryn-preview.mp4` (886×1920, khoảng 25 giây) | Poster frame: chọn khung COMBO ×3 ở **7,99 s (en-US)** / **8,37 s (vi)**; mặc định là 5 s. |
| App Preview iPad | ⟨chưa có; không bắt buộc⟩ | Có thể bỏ qua. |

**Header and Search Results** (tab riêng trên trang version; tuỳ chọn, hiển thị từ iOS/iPadOS 27):

| Chỗ dùng | File | Ghi chú |
|---|---|---|
| Universal (header + search) | `~/auryn-store-screenshots/exports/ios/creative-assets/universal-16x9/{en-US,vi}.png` (5244×2950) | Cách đơn giản nhất: một file cho cả hai chỗ. |
| Product page header | `…/creative-assets/header-21x9/{en-US,vi}.png` (3840×1646) | Dùng nếu muốn bản riêng, chữ to hơn so với bản universal. |
| Search results | `…/creative-assets/search-3x2/{en-US,vi}.png` (3840×2560) | Như trên. |

Trước khi lưu, bấm **Preview** để xem ảnh bị cắt ra sao trên từng thiết bị.

## 8. Accessibility Nutrition Labels (hiện là tuỳ chọn)

Khai cho iPhone và iPad. Chỉ đánh dấu những gì người dùng thực sự làm được **trong các tác vụ chính** (chơi, xem thành tích, cài đặt).

| Tính năng | Đề xuất | Căn cứ / việc cần làm |
|---|---|---|
| Dark Interface | ✍️ Có | App luôn dùng giao diện tối (`userInterfaceStyle: dark`). |
| Differentiate Without Color Alone | ✍️ Có | Mỗi ô đều ghi số; màu chỉ là phụ. |
| Sufficient Contrast | ✍️ Có | Test `theme.test.ts` kiểm tương phản chữ ≥ 4.5:1. |
| Reduced Motion | ✍️ Có | Theo cài đặt hệ thống, và có công tắc riêng trong app. |
| Larger Text | ⟨kiểm trước khi khai⟩ | Chữ có giãn theo cỡ chữ hệ thống (có giới hạn). Nên thử ở cỡ AX lớn nhất trên máy thật. |
| VoiceOver | ⟨kiểm trước khi khai⟩ | Có nhãn và thông báo cho bàn cờ và các nước đi, nhưng **chưa đi thử toàn bộ bằng VoiceOver**. |
| Voice Control | ⟨kiểm trước khi khai⟩ | Nút có nhãn; chơi bằng Voice Control cần bật bàn phím mũi tên. Chưa thử. |
| Captions · Audio Descriptions | Không áp dụng | App không có nội dung video hay lời thoại. |

## 9. App Review Information

| Mục | Giá trị | |
|---|---|---|
| Họ tên liên hệ | ⟨…⟩ | ⟨…⟩ |
| Email | ⟨…⟩ | ⟨…⟩ |
| Số điện thoại | ⟨định dạng quốc tế, vd. +84 9xx xxx xxx⟩ | ⟨…⟩ |
| Sign-in required | **No**: không có tài khoản. | ✅ |
| Attachment | Không cần. | ✅ |

<!-- field: reviewNotes | max 4000 bytes -->
```text
Auryn is a single-player 2048-style puzzle. No account, network connection, purchases or ads.

Quick tour:
- Home > Play starts a run. Swipe on the board to move tiles; equal tiles merge.
- Undo (bottom-left) takes back the last move only (single step).
- Reaching 2048 shows a milestone screen; "Keep climbing" continues the same board.
- Records shows lifetime stats; Settings has sound, haptics, reduced motion, arrow pad and language (English / Vietnamese).
- Progress is saved on the device; relaunching resumes the current run.

All data stays on the device (AsyncStorage). The app requests no permissions.
```

## 10. Export compliance và build

| Mục | Giá trị | |
|---|---|---|
| Encryption | `ITSAppUsesNonExemptEncryption = NO` (`app.json` → `usesNonExemptEncryption: false`). App không dùng mã hoá ngoài mức được miễn trừ, nên App Store Connect sẽ không hỏi lại. | ✅ |
| Build production | `pnpm build:ios`, tức `eas build --platform ios --profile production` | ✅ |
| Gửi build lên App Store Connect | `npx eas-cli@latest submit --platform ios --profile production` (cần `ascAppId` ở mục 1) | ✅ |
| TestFlight | ⟨đã cài bản production qua TestFlight và chơi thử trên máy thật? ngày⟩ | ⟨…⟩ |

## 11. Checklist trước khi bấm "Add for Review"

- [x] Privacy Policy URL và Support URL đã mở được, không cần đăng nhập (kiểm tra 2026-10-26: 6 trang trả 200, không bị Deployment Protection chặn).
- [ ] Tên app được App Store Connect chấp nhận (không trùng).
- [ ] `node store/check-metadata.mjs` không báo lỗi.
- [ ] Bản production cài qua TestFlight chạy trên **iPhone thật và iPad**:
  - vuốt mượt;
  - âm thanh tôn trọng nút gạt im lặng;
  - mở lại app thì vẫn chơi tiếp được ván cũ.
- [ ] Đã xác nhận đường dẫn dev `/dev` **không hoạt động** trong bản production (nó tự chuyển về Home khi `__DEV__` là false).
- [ ] Đã upload đủ 8 ảnh × 2 ngôn ngữ cho iPhone 6.9" và iPad 13", đúng thứ tự 01→08.
- [ ] App Preview: đã đặt poster frame (mục 7).
- [ ] Age rating ra 4+; App Privacy khai theo mục 4 (Diagnostics, Device ID, Coarse Location; Not linked; No tracking).
- [ ] Trang Privacy Policy đang chạy đã cập nhật theo Phụ lục A (bản cũ ghi "Data we collect: none").
- [ ] DSA trader status đã khai, hoặc đã bỏ EU khỏi Availability.
- [ ] Đã chọn build ở phần "Build" của version 1.0.0.
- [ ] Release: Manual.

---

## Phụ lục A: bản nháp Privacy Policy (đăng ở một URL công khai)

```text
Auryn — Privacy Policy
Last updated: ⟨date⟩

Auryn is a single-player puzzle game made by ⟨your name or company⟩.

Data we collect: Auryn has no account, no advertising and no analytics about how you play.
To fix bugs, the app sends crash and error reports and app performance measurements (such as
launch time) to our error-reporting provider, Expo (Expo Observe). Each report includes a random
identifier for this installation (not your name, Apple ID or advertising identifier), your device
model, OS version and language, the app version, and your IP address as part of the network
request. We use this only to keep the app working. It is not linked to you, not used for
advertising, and not sold or shared with data brokers. Expo keeps these records for about 90 days.

Game Center (optional): if you sign in to Game Center, your scores are sent to Apple to show on
leaderboards. Apple handles that data under its own privacy policy.

Data on your device: your current game, statistics and settings are saved only on your device
so you can continue later. Deleting the app removes them.

Permissions: Auryn does not request access to your camera, microphone, location, contacts or photos.

Children: the app is suitable for all ages. It collects no personal information from anyone,
including children; only the crash and performance reports described above.

Changes: if this ever changes, we will update this page and the App Store privacy details first.

Contact: ⟨email⟩
```

## Phụ lục B: những điểm tôi chưa xác minh

- Tên "Auryn" còn trống trên App Store hay không.
- Chưa đi thử app bằng VoiceOver, Voice Control hay cỡ chữ lớn nhất, nên mục 8 để bạn quyết định.
- Chưa chạy bản build production / TestFlight trên máy thật. Mọi capture đều từ simulator, bản debug.
- Thuế, ngân hàng, Paid Apps Agreement: app miễn phí nên không cần Paid Apps Agreement, nhưng tài khoản phải đồng ý Apple Developer Program License Agreement mới nhất.
