import { GradeCurriculum } from '../types/curriculum';

export const grade9Data: GradeCurriculum = {
  grade: 9,
  title: 'Công Nghệ 9',
  subTitle: 'Trải Nghiệm Nghề Nghiệp · Mô Đun Lắp Đặt Mạng Điện Trong Nhà',
  colorScheme: {
    primary: 'amber-400',
    border: 'border-amber-500/40',
    glow: 'shadow-[0_0_25px_rgba(245,158,11,0.25)]',
    badgeBg: 'bg-amber-950/60 text-amber-300 border-amber-800',
    accent: '#f59e0b',
  },
  chapters: [
    {
      id: 'cn9-mod-dien',
      grade: 9,
      title: 'Mô Đun: Lắp Đặt Mạng Điện Trong Nhà',
      code: 'CN9_MOD_HOME_ELECTRICS',
      description: 'Chương trình trải nghiệm nghề nghiệp Công nghệ 9: Kỹ thuật lắp đặt mạng điện trong gia đình, khí cụ đóng cắt bảo vệ, phụ kiện lấy điện và an toàn điện dân dụng.',
      lessons: [
        {
          id: 'cn9-b1',
          grade: 9,
          chapterId: 'cn9-mod-dien',
          chapterTitle: 'Mô Đun: Lắp Đặt Mạng Điện Trong Nhà',
          lessonNumber: 1,
          title: 'Bài 1. Thiết bị đóng cắt và lấy điện trong gia đình',
          moduleCode: 'ELEC_SWITCH_OUTLET_B1',
          description: 'Nghiên cứu chi tiết chức năng, cấu tạo và thông số kĩ thuật của các thiết bị đóng cắt (công tắc điện, cầu dao, aptomat) và thiết bị lấy điện (ổ cắm điện, phích cắm điện) trong gia đình.',
          summary: [
            'I. THIẾT BỊ ĐÓNG CẮT:\n1. Công tắc điện:\n• a) Chức năng: Đóng, cắt mạch điện chiếu sáng hoặc các đồ dùng điện công suất nhỏ (quạt, đèn...); thường mắc trên dây pha, nối tiếp với tải và sau thiết bị bảo vệ.\n• b) Cấu tạo: Vỏ cách điện (nhựa nhiệt rắn, sứ), các cực dẫn điện (cực động và cực tĩnh bằng đồng đàn hồi) và bộ phận tác động (núm bật, phím bấm).\n• c) Thông số kĩ thuật: Điện áp định mức Uđm (220V, 250V), cường độ dòng điện định mức Iđm (5A, 6A, 10A, 16A).\n\n2. Cầu dao:\n• a) Chức năng: Đóng, cắt đồng thời cả nguồn điện (dây pha và dây trung tính) vào mạng điện hoặc từng nhánh phụ tải có công suất vừa và lớn; ngắt nguồn an toàn khi sửa chữa.\n• b) Cấu tạo: Vỏ đế cách điện bằng sứ hoặc nhựa chịu nhiệt Bakelite, các cực dẫn điện gồm lưỡi dao (cực động) và ngàm kẹp (cực tĩnh) bằng đồng, tay nắm thao tác cách điện.\n• c) Thông số kĩ thuật: Uđm (220V, 250V, 500V), Iđm (15A, 20A, 30A, 60A, 100A), số cực (2 cực cho 1 pha, 3 cực cho 3 pha).\n\n3. Aptomat (Cầu dao tự động):\n• a) Chức năng: Thiết bị đóng cắt tự động kết hợp chức năng của cầu dao và cầu chì; tự động ngắt mạch khi quá tải hoặc ngắn mạch; loại chống giật (ELCB/RCBO) còn ngắt khi có dòng rò.\n• b) Cấu tạo: Vỏ nhựa đúc khối chịu nhiệt chống cháy, hệ thống tiếp điểm kèm buồng dập hồ quang, cơ cấu truyền động với cần gạt tay kết hợp rơ le nhiệt (ngắt quá tải) và rơ le điện từ (ngắt ngắn mạch tức thời).\n• c) Thông số kĩ thuật: Uđm (220V/240V 1 pha, 380V/415V 3 pha), Iđm (6A, 10A, 16A, 20A, 25A, 32A, 40A, 50A, 63A), dòng cắt ngắn mạch Icu (4.5kA, 6kA), dòng rò định mức IΔn (30mA).',
            'II. THIẾT BỊ LẤY ĐIỆN:\n1. Ổ cắm điện:\n• a) Chức năng: Dùng để lấy điện từ mạng điện gia đình cung cấp cho các đồ dùng điện di động (nồi cơm, quạt, tivi, máy tính, tủ lạnh...); lắp cố định trên bảng điện hoặc âm tường.\n• b) Cấu tạo: Vỏ nhựa cách điện chống cháy (có màng che an toàn trẻ em), chấu tiếp điện bằng hợp kim đồng đàn hồi giữ chặt chân phích, cực tiếp địa PE (đối với ổ 3 chấu).\n• c) Thông số kĩ thuật: Uđm (220V - 250V), Iđm (10A, 16A), công suất chịu tải tối đa (2200W, 3500W).\n\n2. Phích cắm điện:\n• a) Chức năng: Gắn vào đầu dây dẫn của đồ dùng điện di động, cắm vào ổ cắm để lấy điện từ nguồn cấp cho đồ dùng hoạt động cơ động, linh hoạt.\n• b) Cấu tạo: Thân vỏ cách điện bằng nhựa/cao su chịu va đập bảo vệ mối nối dây, chốt cắm (chân cắm tròn hoặc dẹt bằng đồng/đồng mạ niken), kẹp giữ dây cáp.\n• c) Thông số kĩ thuật: Uđm (220V - 250V), Iđm (2.5A, 6A, 10A, 16A), kiểu chân cắm (chân tròn Ø4mm/Ø4.8mm, chân dẹt, 2 chấu hoặc 3 chấu).',
          ],
          keyPoints: [
            'Thiết bị đóng cắt gồm: Công tắc điện (đóng cắt tải nhỏ, mắc trên dây pha), Cầu dao (đóng cắt đồng thời pha và trung tính), Aptomat (tự động ngắt khi quá tải và ngắn mạch).',
            'Thiết bị lấy điện gồm: Ổ cắm điện (cố định trên tường/bảng điện) và Phích cắm điện (nối di động vào đồ dùng điện).',
            'Mọi thiết bị điện đều có 2 thông số cơ bản cốt lõi: Điện áp định mức (Uđm tính bằng Vôn - V) và Dòng điện định mức (Iđm tính bằng Ampe - A). Tuyệt đối không sử dụng quá thông số định mức để phòng chống cháy nổ.',
            'Aptomat chống giật (ELCB/RCBO) bảo vệ an toàn tính mạng con người khi dòng rò vượt quá 30mA.',
          ],
          specs: [
            { label: 'Nhóm thiết bị đóng cắt', value: 'Công tắc điện, Cầu dao, Aptomat (Cầu dao tự động)' },
            { label: 'Nhóm thiết bị lấy điện', value: 'Ổ cắm điện (cố định), Phích cắm điện (di động)' },
            { label: 'Điện áp định mức lưới điện gia đình', value: '220V AC (xoay chiều tần số 50Hz)' },
            { label: 'Dòng điện định mức công tắc / ổ cắm', value: '5A - 16A (công tắc), 10A - 16A (ổ cắm điện)' },
            { label: 'Dòng điện định mức cầu dao / Aptomat', value: '10A, 16A, 20A, 32A, 40A, 63A' },
            { label: 'Ngưỡng dòng rò an toàn (ELCB)', value: '30mA (tự động ngắt trong 0.03 giây)' },
          ],
          practicalProject: 'Quan sát mạng điện gia đình em: Thống kê số lượng công tắc, cầu dao/aptomat, ổ cắm điện và ghi chép thông số kỹ thuật (Uđm, Iđm) ghi trên nhãn vỏ của từng thiết bị.',
          codeSimulation: {
            title: 'Mô phỏng Đóng cắt & Quá tải Mạng điện gia đình (Circuit Breaker Simulator)',
            lang: 'typescript',
            interactiveType: 'circuit_breaker',
            description: 'Trình mô phỏng cơ chế đóng cắt bằng tay của Aptomat & Công tắc, thử nghiệm hiện tượng quá tải khi cắm nhiều thiết bị và kích hoạt cơ chế tự ngắt bảo vệ an toàn.',
            code: `// MÔ PHỎNG ĐÓNG CẮT & BẢO VỆ APTOMAT - CÔNG CỤ STEM
interface CircuitStatus {
  breakerOn: boolean;
  switchOn: boolean;
  ratedCurrent: number; // 16A
  totalLoadAmps: number;
  isOverloaded: boolean;
}

function evaluateCircuit(breaker: boolean, sw: boolean, loadAmps: number): string {
  if (!breaker) return "Mạch ngắt hoàn toàn tại Aptomat nguồn.";
  if (!sw) return "Aptomat đóng, nhưng công tắc mở (Đèn tắt).";
  if (loadAmps > 16.0) {
    return "CẢNH BÁO: Quá tải! Aptomat tự động ngắt (Bimetal trip).";
  }
  return "Mạch điện hoạt động an toàn và ổn định.";
}`,
          },
          quiz: [
            {
              question: 'Thiết bị nào sau đây vừa có chức năng đóng cắt mạch điện bằng tay, vừa tự động ngắt mạch khi có sự cố quá tải hoặc ngắn mạch?',
              options: [
                'Aptomat (Cầu dao tự động)',
                'Công tắc điện đơn cực',
                'Ổ cắm điện 2 chấu',
                'Phích cắm điện chân tròn',
              ],
              answerIndex: 0,
              explanation: 'Aptomat kết hợp chức năng của cầu dao và cầu chì, tự ngắt khi quá tải (nhờ rơ le nhiệt) hoặc ngắn mạch (nhờ rơ le điện từ).',
            },
            {
              question: 'Trong mạng điện gia đình, công tắc điện thường được lắp đặt ở vị trí nào để đảm bảo an toàn điện?',
              options: [
                'Mắc trên dây pha (dây nóng), nối tiếp với phụ tải và sau thiết bị bảo vệ',
                'Mắc trên dây trung tính (dây mát) trước phụ tải',
                'Mắc song song với bóng đèn chiếu sáng',
                'Mắc trực tiếp nối tắt giữa dây pha và dây trung tính',
              ],
              answerIndex: 0,
              explanation: 'Công tắc phải mắc trên dây pha để khi ngắt công tắc, phụ tải không còn điện thế nguy hiểm, an toàn khi thay bóng đèn hay sửa chữa.',
            },
            {
              question: 'Thiết bị lấy điện dùng để cắm nối di động vào nguồn điện cung cấp cho đồ dùng điện là gì?',
              options: [
                'Phích cắm điện',
                'Ổ cắm điện',
                'Cầu dao',
                'Công tắc hai chiều',
              ],
              answerIndex: 0,
              explanation: 'Phích cắm điện được gắn ở đầu dây đồ dùng điện, dùng để cắm vào ổ cắm lấy điện cơ động.',
            },
            {
              question: 'Bộ phận dẫn điện (tiếp điểm) của công tắc, cầu dao và ổ cắm điện thường được làm bằng vật liệu gì?',
              options: [
                'Đồng hoặc hợp kim đồng có tính đàn hồi cao',
                'Nhựa cứng Bakelite chống cháy',
                'Sứ cách điện phủ men',
                'Cao su tổng hợp cách nhiệt',
              ],
              answerIndex: 0,
              explanation: 'Các cực dẫn điện làm bằng đồng hoặc hợp kim của đồng vì đồng dẫn điện tốt, ít bị oxy hóa và đàn hồi giữ tiếp xúc chặt chẽ.',
            },
            {
              question: 'Ý nghĩa của số ghi "220V - 10A" trên vỏ một công tắc điện là gì?',
              options: [
                'Điện áp định mức là 220V và cường độ dòng điện định mức là 10A',
                'Công tắc chỉ hoạt động được khi dòng điện đúng bằng 10A',
                'Công suất tiêu thụ điện của công tắc là 2200W',
                'Công tắc tạo ra nguồn điện 220V và 10A',
              ],
              answerIndex: 0,
              explanation: '220V là điện áp định mức an toàn, 10A là cường độ dòng điện định mức tối đa cho phép chạy qua tiếp điểm liên tục.',
            },
          ],
        },
      ],
    },
  ],
};
