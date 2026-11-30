const fs = require('fs');
const path = require('path');

const adminFile = path.resolve(__dirname, '..', 'apps', 'admin', 'src', 'app', 'AdminControlPanel.tsx');
let code = fs.readFileSync(adminFile, 'utf8');

// 1. Add 'Compass' to lucide-react imports if missing
if (!code.includes('Compass,')) {
  code = code.replace(
    /import\s*\{\s*LayoutDashboard,/,
    'import {\n  Compass,\n  LayoutDashboard,'
  );
}

// 2. Add 'consultations' to activeModule state type
if (!code.includes("| 'consultations'")) {
  code = code.replace(
    "| 'vouchers'",
    "| 'vouchers'\n    | 'consultations'"
  );
}

// 3. Add 'consultations' to accessibleModules
if (!code.includes("'vouchers', 'consultations'")) {
  code = code.replace(
    "'vouchers', 'appearance'",
    "'vouchers', 'consultations', 'appearance'"
  );
}

// 4. Add sidebar item for consultations
if (!code.includes("id: 'consultations'")) {
  code = code.replace(
    "              { id: 'vouchers', label: 'Đăng ký nhận tin & mã ưu đãi', icon: Mail },",
    "              { id: 'vouchers', label: 'Đăng ký nhận tin & mã ưu đãi', icon: Mail },\n              { id: 'consultations', label: 'Tư vấn bản mệnh & Phong thủy', icon: Compass },"
  );
}

// 5. Add activeModule render for consultations
if (!code.includes("activeModule === 'consultations'")) {
  code = code.replace(
    "{activeModule === 'vouchers' && <NewsletterVouchersModule onToast={showToast} />}",
    "{activeModule === 'vouchers' && <NewsletterVouchersModule onToast={showToast} />}\n          {activeModule === 'consultations' && <ConsultationsAnalyticsModule onToast={showToast} />}"
  );
}

// 6. Add '⚠️ Thiếu ảnh' and collection badges to Products table
if (!code.includes("⚠️ Thiếu ảnh")) {
  code = code.replace(
    "{p.isFeatured && <span className=\"bg-[#FFF7DB] text-[#8B5E00] text-[10px] px-1.5 py-0.5\">{labels.featured}</span>}",
    `{p.isFeatured && <span className="bg-[#FFF7DB] text-[#8B5E00] text-[10px] px-1.5 py-0.5">{labels.featured}</span>}
                      {p.collection && <span className="bg-[#FAF3E0] text-[#8A6420] text-[10px] px-1.5 py-0.5 font-medium">BST: {p.collection}</span>}
                      {(p.needsPhoto || p.needs_photo) && (
                        <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] px-1.5 py-0.5 font-semibold">
                          ⚠️ Thiếu ảnh
                        </span>
                      )}`
  );
}

// 7. Append ConsultationsAnalyticsModule at the end
const consultationModuleCode = `

// ─── MODULE: THỐNG KÊ TƯ VẤN BẢN MỆNH & PHONG THỦY ─────────────────────────
function ConsultationsAnalyticsModule({ onToast }: { onToast: (m: string) => void }) {
  const [data, setData] = useState<{
    totalSessions: number;
    completedSessions: number;
    completionRate: number;
    vouchersCopied: number;
    cardsDownloaded: number;
    elements: { element: string; count: number }[];
    wishes: { wish: string; count: number }[];
    recipients: { recipient: string; count: number }[];
    recent: any[];
  }>({
    totalSessions: 0,
    completedSessions: 0,
    completionRate: 0,
    vouchersCopied: 0,
    cardsDownloaded: 0,
    elements: [],
    wishes: [],
    recipients: [],
    recent: [],
  });

  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await adminFetch('/api/v1/analytics/consultations');
      if (res.ok) {
        const json = await res.json();
        if (json?.data) {
          setData(json.data);
        }
      }
    } catch {
      onToast('Không thể tải báo cáo tư vấn bản mệnh');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const elementNames: Record<string, string> = {
    METAL: 'Mệnh Kim (Thạch Anh, Bạch Ngọc)',
    WOOD: 'Mệnh Mộc (Ngọc Bích, Cẩm Thạch)',
    WATER: 'Mệnh Thủy (Hắc Diệu Thạch, Lam Ngọc)',
    FIRE: 'Mệnh Hỏa (Ruby Đỏ, Thạch Anh Hồng)',
    EARTH: 'Mệnh Thổ (Hoàng Kim, Mắt Hổ Nâu)',
  };

  const wishLabels: Record<string, string> = {
    career: 'Sự nghiệp & thăng tiến',
    wealth: 'Tài lộc & may mắn',
    love: 'Tình duyên & hạnh phúc',
    peace: 'Bình an & sức khỏe',
    patron: 'Quý nhân phù trợ',
    confidence: 'Tự tin tỏa sáng',
  };

  const recipientLabels: Record<string, string> = {
    self: 'Cho chính mình',
    mother: 'Tặng mẹ',
    lover: 'Tặng người yêu / vợ',
    friend: 'Tặng bạn bè / tri kỷ',
  };

  const handleExportCSV = () => {
    if (!data.recent || data.recent.length === 0) {
      onToast('Chưa có dữ liệu lượt tư vấn để xuất CSV');
      return;
    }

    const headers = [
      'Thời gian',
      'Mã phiên',
      'Năm sinh',
      'Can Chi',
      'Bản mệnh',
      'Ý niệm mong muốn',
      'Người nhận',
      'Đã hoàn tất',
      'Đã tải thẻ',
      'Đã lưu voucher',
    ];

    const rows = data.recent.map((r) => [
      \`"\${new Date(r.created_at).toLocaleString('vi-VN')}"\`,
      \`"\${r.session_id || ''}"\`,
      \`"\${r.birth_year || ''}"\`,
      \`"\${r.can_chi || ''}"\`,
      \`"\${r.element || ''}"\`,
      \`"\${wishLabels[r.wish] || r.wish || ''}"\`,
      \`"\${recipientLabels[r.recipient] || r.recipient || ''}"\`,
      \`"\${r.is_completed ? 'Hoàn tất' : 'Dở dang'}"\`,
      \`"\${r.card_downloaded ? 'Có' : 'Không'}"\`,
      \`"\${r.voucher_copied ? 'Có' : 'Không'}"\`,
    ]);

    const csvContent = '\\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = \`Bao-cao-tu-van-ban-menh-\${new Date().toISOString().slice(0, 10)}.csv\`;
    link.click();
    URL.revokeObjectURL(url);
    onToast('Đã xuất báo cáo CSV thành công');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2A2820]">
            Báo cáo Tư vấn bản mệnh & Phong thủy
          </h1>
          <p className="text-xs text-[#8A8578] mt-1">
            Theo dõi lượt tra cứu ngũ hành, tỷ lệ hoàn tất 3 bước, nguyện vọng khách hàng và danh sách sản phẩm gợi ý.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchAnalytics}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#E5E0D5] hover:bg-[#FAF8F5] text-xs font-medium text-[#2A2820] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#8A8578]" />
            <span>Làm mới</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#4A5240] hover:bg-[#3D4435] text-xs font-semibold text-white transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#EBCB8B]" />
            <span>Xuất CSV (UTF-8 BOM)</span>
          </button>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E0D5] p-5 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A8578]">
            Tổng lượt tra cứu
          </div>
          <div className="text-3xl font-serif font-bold text-[#2A2820]">
            {data.totalSessions}
          </div>
          <div className="text-[11px] text-[#4A5240]">Lượt tư vấn trên toàn hệ thống</div>
        </div>

        <div className="bg-white border border-[#E5E0D5] p-5 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A8578]">
            Tỷ lệ hoàn tất 3 bước
          </div>
          <div className="text-3xl font-serif font-bold text-emerald-700">
            {data.completionRate}%
          </div>
          <div className="text-[11px] text-[#8A8578]">{data.completedSessions} lượt xem thẻ kết quả</div>
        </div>

        <div className="bg-white border border-[#E5E0D5] p-5 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A8578]">
            Lưu mã ưu đãi FENGSHUI10
          </div>
          <div className="text-3xl font-serif font-bold text-[#B8965A]">
            {data.vouchersCopied}
          </div>
          <div className="text-[11px] text-[#8A8578]">Khách hàng sao chép mã giảm giá</div>
        </div>

        <div className="bg-white border border-[#E5E0D5] p-5 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A8578]">
            Tải thẻ bản mệnh (PNG)
          </div>
          <div className="text-3xl font-serif font-bold text-blue-700">
            {data.cardsDownloaded}
          </div>
          <div className="text-[11px] text-[#8A8578]">Lượt tải hình ảnh thẻ chia sẻ</div>
        </div>
      </div>

      {/* 2 Columns: Ngũ Hành Breakdown & Wishes Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Phân bổ Ngũ Hành */}
        <div className="bg-white border border-[#E5E0D5] p-6 space-y-4">
          <h2 className="font-serif font-bold text-base text-[#2A2820]">
            Phân bổ Bản Mệnh khách hàng
          </h2>
          <div className="space-y-3">
            {data.elements.length === 0 ? (
              <p className="text-xs text-[#8A8578] italic">Chưa có đủ dữ liệu phân bổ ngũ hành.</p>
            ) : (
              data.elements.map((el) => {
                const pct = data.totalSessions > 0 ? Math.round((el.count / data.totalSessions) * 100) : 0;
                return (
                  <div key={el.element} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#2A2820]">
                        {elementNames[el.element] || el.element}
                      </span>
                      <span className="text-[#8A8578] font-mono">
                        {el.count} lượt ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-[#FAF8F5] h-2.5 overflow-hidden border border-[#E5E0D5]">
                      <div
                        className="bg-[#4A5240] h-full"
                        style={{ width: \`\${Math.min(pct, 100)}%\` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Phân bổ Nguyện Vọng */}
        <div className="bg-white border border-[#E5E0D5] p-6 space-y-4">
          <h2 className="font-serif font-bold text-base text-[#2A2820]">
            Phân bổ Ý niệm & Nguyện vọng
          </h2>
          <div className="space-y-3">
            {data.wishes.length === 0 ? (
              <p className="text-xs text-[#8A8578] italic">Chưa có đủ dữ liệu nguyện vọng.</p>
            ) : (
              data.wishes.map((w) => {
                const pct = data.totalSessions > 0 ? Math.round((w.count / data.totalSessions) * 100) : 0;
                return (
                  <div key={w.wish} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#2A2820]">
                        {wishLabels[w.wish] || w.wish}
                      </span>
                      <span className="text-[#8A8578] font-mono">
                        {w.count} lượt ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-[#FAF8F5] h-2.5 overflow-hidden border border-[#E5E0D5]">
                      <div
                        className="bg-[#B8965A] h-full"
                        style={{ width: \`\${Math.min(pct, 100)}%\` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Table: Recent Consultations */}
      <div className="bg-white border border-[#E5E0D5] overflow-hidden">
        <div className="p-4 border-b border-[#E5E0D5] flex items-center justify-between">
          <h2 className="font-serif font-bold text-base text-[#2A2820]">
            30 lượt tra cứu bản mệnh gần nhất
          </h2>
          <span className="text-xs text-[#8A8578]">
            Hiển thị tối đa 30 bản ghi gần nhất
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#8A8578] border-b border-[#E5E0D5]">
              <tr>
                <th className="py-2.5 px-3">Thời gian</th>
                <th className="py-2.5 px-3">Năm sinh</th>
                <th className="py-2.5 px-3">Can Chi</th>
                <th className="py-2.5 px-3">Bản mệnh</th>
                <th className="py-2.5 px-3">Ý niệm</th>
                <th className="py-2.5 px-3">Đối tượng</th>
                <th className="py-2.5 px-3">Trạng thái</th>
                <th className="py-2.5 px-3">Tải thẻ</th>
                <th className="py-2.5 px-3">Lưu mã</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5]">
              {data.recent.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[#8A8578] italic">
                    Chưa có lượt tra cứu bản mệnh nào được ghi nhận.
                  </td>
                </tr>
              ) : (
                data.recent.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF8F5]">
                    <td className="py-3 px-3 whitespace-nowrap text-[#666]">
                      {new Date(row.created_at).toLocaleString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-3 font-medium text-[#2A2820]">
                      {row.birth_year || '—'}
                      {row.birth_date && (
                        <span className="text-[10px] text-[#8A8578] block">({row.birth_date})</span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-serif font-semibold text-[#3A1512]">
                      {row.can_chi || '—'}
                    </td>
                    <td className="py-3 px-3">
                      <span className="bg-[#FAF3E0] text-[#8A6420] text-[10px] px-1.5 py-0.5 font-medium border border-[#D9B672]/40">
                        {row.element || '—'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#554238]">
                      {wishLabels[row.wish] || row.wish || '—'}
                    </td>
                    <td className="py-3 px-3 text-[#554238]">
                      {recipientLabels[row.recipient] || row.recipient || '—'}
                    </td>
                    <td className="py-3 px-3">
                      {row.is_completed ? (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] px-1.5 py-0.5 font-medium">
                          ✓ Hoàn tất
                        </span>
                      ) : (
                        <span className="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.5 font-medium">
                          Bước {row.completed_step || 1}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {row.card_downloaded ? (
                        <span className="text-blue-700 font-bold">✓</span>
                      ) : (
                        <span className="text-[#C5B8A5]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {row.voucher_copied ? (
                        <span className="text-emerald-700 font-bold">✓</span>
                      ) : (
                        <span className="text-[#C5B8A5]">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
`;

if (!code.includes('function ConsultationsAnalyticsModule')) {
  code += consultationModuleCode;
}

fs.writeFileSync(adminFile, code, 'utf8');
console.log('Successfully updated AdminControlPanel.tsx with ConsultationsAnalyticsModule & photo flag!');
