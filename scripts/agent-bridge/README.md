# Antigravity ↔ Astra Dual-Agent Bridge

Cầu nối điều phối 2 AI cục bộ theo cơ chế **Maker–Checker** (1 AI điều phối & kiểm chứng độc lập, 1 AI thực thi) đi kèm bảng điều khiển trực quan thời gian thực (SSE).

## 1. Mở Giao diện Trực quan (Live Visual Dashboard)

```powershell
npm run bridge:ui
```

Mở trình duyệt tại: **`http://127.0.0.1:4310`**

* **2 thẻ HUD trạng thái sống:** Nhìn ngay Antigravity và Astra đang `Sẵn sàng`, `Đang làm`, `Chờ Astra` hay `Đang kiểm chứng` cùng bộ đếm giây chạy thực.
* **Thanh tiến trình 5 bước:** `Giao việc` → `Đóng gói` → `Astra thực thi` → `Kiểm chứng Diff/Test` → `Hoàn tất`.
* **Kanban 4 cột & Drawer kiểm chứng:** Xem phần trăm tiến độ, copy nhanh prompt cho Astra, xem `git diff --stat` và kết quả test thật.

## 2. Kết nối Astra (ChatGPT IDE / Codex CLI)

### Cách A — Gắn MCP Server (khuyên dùng)
Thêm cấu hình sau vào MCP config của ChatGPT IDE / Codex CLI (`~/.codex/config.toml` hoặc file JSON MCP):

**Dạng JSON:**
```json
{
  "mcpServers": {
    "hotelsaas-agent-bridge": {
      "command": "node",
      "args": ["C:/Projects/hotel-sass-rbac/scripts/agent-bridge/mcp-server.mjs"]
    }
  }
}
```

**Dạng TOML (`~/.codex/config.toml`):**
```toml
[mcp_servers.hotelsaas-agent-bridge]
command = "node"
args = ["C:/Projects/hotel-sass-rbac/scripts/agent-bridge/mcp-server.mjs"]
```

### Cách B — Gọi CLI trực tiếp (hoặc dán prompt 1-click từ UI)
```powershell
node scripts/agent-bridge/bridge-cli.mjs status
node scripts/agent-bridge/bridge-cli.mjs claim TSK-001 --client "ChatGPT IDE"
node scripts/agent-bridge/bridge-cli.mjs progress TSK-001 --percent 60 --note "Đang cập nhật"
node scripts/agent-bridge/bridge-cli.mjs report TSK-001 --summary "Đã hoàn thành" --sources "file:line"
```

### Cách C — Tự động gọi CLI từ nút "Chạy Astra CLI"
Đặt biến môi trường `ASTRA_CLI_CMD` trỏ tới lệnh CLI (hoặc cài `codex` vào `PATH`):
```powershell
$env:ASTRA_CLI_CMD = "codex exec -"
npm run bridge:ui
```

## 3. Kiểm thử cầu nối
```powershell
npm run bridge:test
```
