import { ExamGradeLevel } from '../types/curriculum';

export interface MultipleChoiceQuestion {
  id: number;
  question: string;
  options: {
    key: 'A' | 'B' | 'C' | 'D';
    text: string;
  }[];
  correctAnswer: 'A' | 'B' | 'C' | 'D';
}

export interface EssayQuestion {
  id: number;
  question: string;
  suggestedAnswer: string[];
}

export interface GradeExamSet {
  grade: ExamGradeLevel;
  title: string;
  subTitle: string;
  multipleChoice: MultipleChoiceQuestion[];
  essay: EssayQuestion[];
}

export interface StudentSubmission {
  id: string;
  grade: ExamGradeLevel;
  studentName: string;
  nickname?: string;
  studentClass: string;
  submittedAt: string;
  durationMinutes: number;
  multipleChoiceAnswers: Record<number, 'A' | 'B' | 'C' | 'D'>;
  essayAnswers: Record<number, string>;
  correctCount: number;
  totalMC: number;
  mcScoreOn10: number;
  teacherEssayScores?: Record<number, number>;
  teacherFeedback?: string;
  finalScore?: number;
  status: 'submitted' | 'graded';
}

export interface TabViolationEvent {
  time: string;
  type: 'tab_switch' | 'window_blur';
  durationSec?: number;
}

export interface LiveExamSession {
  id: string;
  grade: ExamGradeLevel;
  studentName: string;
  nickname?: string;
  studentClass: string;
  startedAt: string;
  startedAtMs: number;
  lastActiveAtMs: number;
  elapsedSeconds: number;
  currentQuestionId: number;
  answeredCount: number;
  totalMC: number;
  multipleChoiceAnswers: Record<number, 'A' | 'B' | 'C' | 'D'>;
  essayAnswers?: Record<number, string>;
  tabSwitchCount: number;
  isTabFocused: boolean;
  violationLogs: TabViolationEvent[];
  status: 'in_progress' | 'submitted';
}

export const TEACHER_PASSWORDS = ['giaovienfscbn', 'taind93'];
export const TEACHER_EXAM_PASS = 'giaovienfscbn';

export const isTeacherPasswordValid = (input: string): boolean => {
  if (!input) return false;
  const trimmed = input.trim();
  return TEACHER_PASSWORDS.includes(trimmed);
};

export const EXAM_STORAGE_KEY = 'cong_nghe_thcs_exam_submissions_v2';

// ==========================================
// MỐC DANH HIỆU BẢNG VINH DANH & KHÁCH THAM QUAN
// ==========================================
export type RankTier = 'nguyen_soai' | 'tuong_quan' | 'cao_thu' | 'tan_thu';

export interface RankTierInfo {
  tier: RankTier;
  title: string;
  badge: string;
  shortBadge: string;
  scoreRange: string;
  description: string;
  themeColor: string;
}

export const RANK_TIER_CONFIG: Record<RankTier, RankTierInfo> = {
  nguyen_soai: {
    tier: 'nguyen_soai',
    title: 'Nguyên soái',
    badge: '👑 Nguyên soái',
    shortBadge: '👑 Nguyên soái',
    scoreRange: '10.0',
    description: '10 điểm tuyệt đối - Xuất sắc toàn diện',
    themeColor: 'amber',
  },
  tuong_quan: {
    tier: 'tuong_quan',
    title: 'Tướng quân',
    badge: '🎖️ Tướng quân',
    shortBadge: '🎖️ Tướng quân',
    scoreRange: '9.0 - 9.9',
    description: 'Trên 9 dưới 10 điểm - Thủ lĩnh công nghệ',
    themeColor: 'purple',
  },
  cao_thu: {
    tier: 'cao_thu',
    title: 'Cao thủ',
    badge: '⚔️ Cao thủ',
    shortBadge: '⚔️ Cao thủ',
    scoreRange: '8.0 - 8.9',
    description: 'Dưới 9 trên 8 điểm - Nắm vững kiến thức',
    themeColor: 'cyan',
  },
  tan_thu: {
    tier: 'tan_thu',
    title: 'Làng tân thủ',
    badge: '🛡️ Làng tân thủ',
    shortBadge: '🛡️ Tân thủ',
    scoreRange: '< 8.0',
    description: 'Dưới 8 điểm - Bước đệm rèn luyện nâng cao',
    themeColor: 'emerald',
  },
};

export function getSubmissionDisplayScore(sub: StudentSubmission): number {
  if (typeof sub.finalScore === 'number' && !isNaN(sub.finalScore)) {
    return sub.finalScore;
  }
  if (sub.teacherEssayScores && Object.keys(sub.teacherEssayScores).length > 0) {
    let totalEssay = 0;
    Object.values(sub.teacherEssayScores).forEach((s) => (totalEssay += s));
    return Number((sub.mcScoreOn10 * 0.7 + totalEssay * 0.3).toFixed(2));
  }
  return sub.mcScoreOn10;
}

export function getRankTier(score: number): RankTier {
  if (score >= 10) return 'nguyen_soai';
  if (score >= 9) return 'tuong_quan';
  if (score >= 8) return 'cao_thu';
  return 'tan_thu';
}

// ==========================================
// CÔNG NGHỆ 6 - ÔN THI CUỐI KÌ (25 CÂU TRẮC NGHIỆM)
// ==========================================
export const GRADE_6_EXAM: GradeExamSet = {
  grade: 6,
  title: 'Công Nghệ 6 - Ôn Thi Cuối Kì',
  subTitle: 'Nhà ở · Xây dựng nhà ở · Ngôi nhà thông minh · Thực phẩm & Dinh dưỡng',
  multipleChoice: [
    {
      id: 1,
      question: 'Nhà ở có vai trò gì đối với con người?',
      options: [
        { key: 'A', text: 'Là nơi sản xuất máy móc.' },
        { key: 'B', text: 'Là nơi bảo vệ con người, phục vụ sinh hoạt và nghỉ ngơi.' },
        { key: 'C', text: 'Là nơi chỉ dùng để chứa đồ.' },
        { key: 'D', text: 'Là nơi chỉ dùng để làm việc.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 2,
      question: 'Nhà ở thường có những khu vực chức năng nào?',
      options: [
        { key: 'A', text: 'Khu vực sinh hoạt chung, khu vực nghỉ ngơi và khu vực vệ sinh.' },
        { key: 'B', text: 'Khu vực trồng cây và chăn nuôi.' },
        { key: 'C', text: 'Khu vực sản xuất và kinh doanh.' },
        { key: 'D', text: 'Khu vực vui chơi ngoài trời.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 3,
      question: 'Đặc điểm chung của nhà ở là gì?',
      options: [
        { key: 'A', text: 'Chỉ có một phòng duy nhất.' },
        { key: 'B', text: 'Không cần có cửa sổ.' },
        { key: 'C', text: 'Có cấu tạo gồm các phần chính như móng, sàn, tường, mái, cửa.' },
        { key: 'D', text: 'Chỉ được xây dựng bằng gỗ.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 4,
      question: 'Nhà ở nông thôn Việt Nam thường có đặc điểm nào?',
      options: [
        { key: 'A', text: 'Thường có sân, vườn và không gian rộng.' },
        { key: 'B', text: 'Luôn nằm trong các tòa nhà cao tầng.' },
        { key: 'C', text: 'Chỉ có một phòng nhỏ.' },
        { key: 'D', text: 'Luôn được xây dựng dưới mặt đất.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 5,
      question: 'Nhà mặt phố thường có đặc điểm nào?',
      options: [
        { key: 'A', text: 'Được xây dựng trên mặt nước.' },
        { key: 'B', text: 'Có mặt tiền hướng ra đường phố.' },
        { key: 'C', text: 'Được xây dựng trên núi cao.' },
        { key: 'D', text: 'Có diện tích sân vườn rất rộng.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 6,
      question: 'Nhà chung cư thường có đặc điểm nào?',
      options: [
        { key: 'A', text: 'Chỉ có một tầng.' },
        { key: 'B', text: 'Được xây dựng trên mặt nước.' },
        { key: 'C', text: 'Có nhiều căn hộ trong một tòa nhà cao tầng.' },
        { key: 'D', text: 'Mỗi căn hộ đều có sân vườn rộng.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 7,
      question: 'Nhà sàn thường được xây dựng ở khu vực nào?',
      options: [
        { key: 'A', text: 'Vùng núi.' },
        { key: 'B', text: 'Trung tâm thành phố.' },
        { key: 'C', text: 'Khu công nghiệp.' },
        { key: 'D', text: 'Khu vực đông dân cư ven biển.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 8,
      question: 'Nhà nổi thường được xây dựng ở đâu?',
      options: [
        { key: 'A', text: 'Trên đồi cao.' },
        { key: 'B', text: 'Trên mặt nước.' },
        { key: 'C', text: 'Trong rừng sâu.' },
        { key: 'D', text: 'Trên núi đá.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 9,
      question: 'Vật liệu nào sau đây thường được sử dụng để xây dựng nhà ở?',
      options: [
        { key: 'A', text: 'Giấy, vải, nhựa mỏng.' },
        { key: 'B', text: 'Tre, nứa, lá cây khô.' },
        { key: 'C', text: 'Gạch, đá, xi măng, thép, gỗ.' },
        { key: 'D', text: 'Bông, len, giấy.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 10,
      question: 'Có mấy bước chính trong xây dựng nhà ở?',
      options: [
        { key: 'A', text: '2 bước.' },
        { key: 'B', text: '3 bước.' },
        { key: 'C', text: '4 bước.' },
        { key: 'D', text: '5 bước.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 11,
      question: 'Bước đầu tiên trong xây dựng nhà ở là gì?',
      options: [
        { key: 'A', text: 'Hoàn thiện.' },
        { key: 'B', text: 'Thi công thô.' },
        { key: 'C', text: 'Trang trí nhà.' },
        { key: 'D', text: 'Thiết kế.' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 12,
      question: 'Công việc nào sau đây thuộc giai đoạn thi công thô?',
      options: [
        { key: 'A', text: 'Xây tường, làm móng, đổ bê tông.' },
        { key: 'B', text: 'Sơn tường, lắp rèm cửa.' },
        { key: 'C', text: 'Trang trí nội thất.' },
        { key: 'D', text: 'Lắp đặt đồ dùng trang trí.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 13,
      question: 'Công việc nào sau đây thuộc giai đoạn hoàn thiện nhà ở?',
      options: [
        { key: 'A', text: 'Đào móng nhà.' },
        { key: 'B', text: 'Xây tường bao.' },
        { key: 'C', text: 'Sơn tường, lát nền, lắp cửa.' },
        { key: 'D', text: 'Đổ bê tông móng.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 14,
      question: 'Ngôi nhà thông minh là ngôi nhà có đặc điểm gì?',
      options: [
        { key: 'A', text: 'Có nhiều tầng.' },
        { key: 'B', text: 'Có các hệ thống và thiết bị được điều khiển tự động hoặc từ xa.' },
        { key: 'C', text: 'Được xây dựng hoàn toàn bằng gỗ.' },
        { key: 'D', text: 'Có diện tích rất rộng.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 15,
      question: 'Đặc điểm tiện ích của ngôi nhà thông minh thể hiện ở việc nào?',
      options: [
        { key: 'A', text: 'Các thiết bị có thể tự động hoạt động theo cài đặt.' },
        { key: 'B', text: 'Các thiết bị luôn phải bật bằng tay.' },
        { key: 'C', text: 'Không sử dụng các thiết bị điện.' },
        { key: 'D', text: 'Không có hệ thống chiếu sáng.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 16,
      question: 'Thiết bị nào giúp tăng tính an ninh, an toàn cho ngôi nhà?',
      options: [
        { key: 'A', text: 'Quạt điện.' },
        { key: 'B', text: 'Máy xay sinh tố.' },
        { key: 'C', text: 'Camera giám sát.' },
        { key: 'D', text: 'Nồi cơm điện.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 17,
      question: 'Việc sử dụng năng lượng tiết kiệm và hiệu quả trong gia đình là gì?',
      options: [
        { key: 'A', text: 'Bật đèn cả ngày.' },
        { key: 'B', text: 'Mở điều hòa khi không có người trong phòng.' },
        { key: 'C', text: 'Sử dụng điện tùy ý.' },
        { key: 'D', text: 'Tắt các thiết bị điện khi không sử dụng.' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 18,
      question: 'Nhóm thực phẩm giàu chất tinh bột, chất đường và chất xơ gồm những thực phẩm nào?',
      options: [
        { key: 'A', text: 'Thịt, cá, trứng.' },
        { key: 'B', text: 'Gạo, ngô, khoai, sắn.' },
        { key: 'C', text: 'Dầu ăn, mỡ động vật.' },
        { key: 'D', text: 'Tôm, cua, cá.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 19,
      question: 'Nhóm thực phẩm giàu chất đạm gồm những thực phẩm nào?',
      options: [
        { key: 'A', text: 'Thịt, cá, trứng, sữa, các loại đậu.' },
        { key: 'B', text: 'Gạo, ngô, khoai.' },
        { key: 'C', text: 'Dầu ăn, mỡ lợn.' },
        { key: 'D', text: 'Đường, mật ong.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 20,
      question: 'Thực phẩm nào sau đây thuộc nhóm giàu chất béo?',
      options: [
        { key: 'A', text: 'Rau cải.' },
        { key: 'B', text: 'Thịt nạc.' },
        { key: 'C', text: 'Dầu ăn, mỡ động vật.' },
        { key: 'D', text: 'Gạo tẻ.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 21,
      question: 'Nhóm thực phẩm giàu vitamin thường có nhiều trong loại thực phẩm nào?',
      options: [
        { key: 'A', text: 'Thịt và cá.' },
        { key: 'B', text: 'Rau xanh và trái cây.' },
        { key: 'C', text: 'Dầu ăn và mỡ.' },
        { key: 'D', text: 'Gạo và ngô.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 22,
      question: 'Nhóm thực phẩm giàu chất khoáng có vai trò gì?',
      options: [
        { key: 'A', text: 'Giúp cơ thể phát triển và duy trì các hoạt động sống.' },
        { key: 'B', text: 'Chỉ cung cấp năng lượng cho cơ thể.' },
        { key: 'C', text: 'Chỉ giúp cơ thể tăng cân.' },
        { key: 'D', text: 'Không có vai trò đối với cơ thể.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 23,
      question: 'Một bữa ăn hợp lí cần đảm bảo điều gì?',
      options: [
        { key: 'A', text: 'Chỉ ăn một loại thực phẩm.' },
        { key: 'B', text: 'Ăn càng nhiều chất béo càng tốt.' },
        { key: 'C', text: 'Có đầy đủ các nhóm chất dinh dưỡng cần thiết với tỉ lệ phù hợp.' },
        { key: 'D', text: 'Chỉ ăn rau và trái cây.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 24,
      question: 'Thói quen nào sau đây là thói quen ăn uống khoa học?',
      options: [
        { key: 'A', text: 'Bỏ bữa sáng thường xuyên.' },
        { key: 'B', text: 'Ăn đúng bữa, đúng cách.' },
        { key: 'C', text: 'Ăn quá no trước khi đi ngủ.' },
        { key: 'D', text: 'Ăn không đúng giờ.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 25,
      question: 'Để cơ thể khỏe mạnh, mỗi người cần uống nước như thế nào?',
      options: [
        { key: 'A', text: 'Chỉ uống nước khi cảm thấy rất khát.' },
        { key: 'B', text: 'Không cần uống nước hằng ngày.' },
        { key: 'C', text: 'Uống càng ít nước càng tốt.' },
        { key: 'D', text: 'Uống đủ nước mỗi ngày.' },
      ],
      correctAnswer: 'D',
    },
  ],
  essay: [],
};

// ==========================================
// CÔNG NGHỆ 7 - ÔN THI CUỐI KÌ (25 CÂU TRẮC NGHIỆM)
// ==========================================
export const GRADE_7_EXAM: GradeExamSet = {
  grade: 7,
  title: 'Công Nghệ 7 - Ôn Thi Cuối Kì',
  subTitle: 'Nhóm cây trồng · Trồng trọt công nghệ cao · Chăm sóc · Thu hoạch · Nhân giống vô tính',
  multipleChoice: [
    {
      id: 1,
      question: 'Cây trồng được chia thành những nhóm chính nào?',
      options: [
        { key: 'A', text: 'Cây thân gỗ, cây thân cỏ, cây thân leo.' },
        { key: 'B', text: 'Cây lương thực, cây thực phẩm, cây công nghiệp, cây ăn quả, cây hoa và cây cảnh.' },
        { key: 'C', text: 'Cây ngắn ngày, cây dài ngày.' },
        { key: 'D', text: 'Cây trồng trong nhà và cây trồng ngoài trời.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 2,
      question: 'Nhóm cây nào sau đây thuộc nhóm cây lương thực?',
      options: [
        { key: 'A', text: 'Cà phê, chè, cao su.' },
        { key: 'B', text: 'Cam, xoài, chuối.' },
        { key: 'C', text: 'Lúa, ngô, khoai, sắn.' },
        { key: 'D', text: 'Rau muống, cải bắp, cà chua.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 3,
      question: 'Ở Việt Nam có những phương thức trồng trọt phổ biến nào?',
      options: [
        { key: 'A', text: 'Trồng trọt ngoài tự nhiên, trong nhà có mái che và trồng trọt kết hợp.' },
        { key: 'B', text: 'Trồng trọt trên núi, dưới nước và trong rừng.' },
        { key: 'C', text: 'Trồng trọt trong chậu, trong vườn và ngoài đồng.' },
        { key: 'D', text: 'Trồng trọt thủ công, trồng trọt công nghiệp và trồng trọt tự động.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 4,
      question: 'Ưu điểm của phương thức trồng trọt trong nhà có mái che là gì?',
      options: [
        { key: 'A', text: 'Không cần chăm sóc cây trồng.' },
        { key: 'B', text: 'Không cần đầu tư cơ sở vật chất.' },
        { key: 'C', text: 'Cây trồng luôn phát triển mà không cần tưới nước.' },
        { key: 'D', text: 'Hạn chế tác động của điều kiện thời tiết bất lợi và sâu bệnh.' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 5,
      question: 'Đặc điểm nào sau đây là đặc điểm cơ bản của trồng trọt công nghệ cao?',
      options: [
        { key: 'A', text: 'Chỉ sử dụng sức lao động của con người.' },
        { key: 'B', text: 'Ứng dụng công nghệ hiện đại, tự động hóa và kiểm soát các yếu tố môi trường trồng trọt.' },
        { key: 'C', text: 'Không sử dụng máy móc trong sản xuất.' },
        { key: 'D', text: 'Chỉ trồng các loại cây lương thực.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 6,
      question: 'Người làm nghề kĩ sư trồng trọt có nhiệm vụ chủ yếu nào sau đây?',
      options: [
        { key: 'A', text: 'Nghiên cứu, tổ chức và quản lí quá trình trồng trọt để cây sinh trưởng, phát triển tốt.' },
        { key: 'B', text: 'Chỉ chăm sóc vật nuôi.' },
        { key: 'C', text: 'Chỉ chế biến các sản phẩm nông nghiệp.' },
        { key: 'D', text: 'Sửa chữa các thiết bị điện tử.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 7,
      question: 'Kĩ sư bảo vệ thực vật làm công việc nào sau đây?',
      options: [
        { key: 'A', text: 'Thiết kế nhà ở.' },
        { key: 'B', text: 'Chế tạo máy móc công nghiệp.' },
        { key: 'C', text: 'Nghiên cứu và phòng trừ sâu, bệnh hại cây trồng.' },
        { key: 'D', text: 'Chăm sóc và điều trị bệnh cho vật nuôi.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 8,
      question: 'Kĩ sư chọn giống cây trồng có nhiệm vụ chủ yếu là gì?',
      options: [
        { key: 'A', text: 'Thu hoạch nông sản.' },
        { key: 'B', text: 'Làm đất và bón phân.' },
        { key: 'C', text: 'Tưới nước cho cây trồng.' },
        { key: 'D', text: 'Nghiên cứu, chọn tạo các giống cây trồng mới có năng suất và chất lượng tốt.' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 9,
      question: 'Làm đất trồng cây gồm những công việc chính nào?',
      options: [
        { key: 'A', text: 'Tưới nước, bón phân, thu hoạch.' },
        { key: 'B', text: 'Cày đất, bừa hoặc đập đất, lên luống.' },
        { key: 'C', text: 'Gieo hạt, tỉa cây, làm cỏ.' },
        { key: 'D', text: 'Phòng trừ sâu bệnh, thu hoạch.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 10,
      question: 'Cày đất có tác dụng gì?',
      options: [
        { key: 'A', text: 'Làm xáo trộn lớp đất mặt, làm đất tơi xốp và vùi lấp cỏ dại.' },
        { key: 'B', text: 'Làm cho đất bị nén chặt.' },
        { key: 'C', text: 'Giúp cây ra hoa nhanh hơn.' },
        { key: 'D', text: 'Tiêu diệt hoàn toàn sâu bệnh.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 11,
      question: 'Bón phân lót thường được thực hiện vào thời điểm nào?',
      options: [
        { key: 'A', text: 'Khi cây đã thu hoạch.' },
        { key: 'B', text: 'Khi cây đang ra hoa.' },
        { key: 'C', text: 'Trước khi gieo trồng hoặc trồng cây.' },
        { key: 'D', text: 'Khi cây đã trưởng thành.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 12,
      question: 'Có những kĩ thuật gieo trồng phổ biến nào?',
      options: [
        { key: 'A', text: 'Cày đất và bừa đất.' },
        { key: 'B', text: 'Tưới nước và bón phân.' },
        { key: 'C', text: 'Tỉa cây và vun xới.' },
        { key: 'D', text: 'Gieo hạt và trồng cây non.' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 13,
      question: 'Khi gieo hạt cần chú ý điều gì?',
      options: [
        { key: 'A', text: 'Gieo hạt càng sâu càng tốt.' },
        { key: 'B', text: 'Gieo đúng thời vụ, đúng mật độ và độ sâu thích hợp.' },
        { key: 'C', text: 'Gieo hạt ở bất cứ thời điểm nào.' },
        { key: 'D', text: 'Không cần quan tâm đến chất lượng hạt giống.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 14,
      question: 'Trồng cây non có ưu điểm gì so với gieo hạt trực tiếp?',
      options: [
        { key: 'A', text: 'Giúp cây có thời gian sinh trưởng trên ruộng ngắn hơn và dễ chăm sóc ban đầu.' },
        { key: 'B', text: 'Không cần tưới nước cho cây.' },
        { key: 'C', text: 'Không cần làm đất trước khi trồng.' },
        { key: 'D', text: 'Cây không bị sâu bệnh gây hại.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 15,
      question: 'Tỉa, dặm cây có tác dụng gì?',
      options: [
        { key: 'A', text: 'Làm đất khô cứng.' },
        { key: 'B', text: 'Làm giảm số lượng cây trồng.' },
        { key: 'C', text: 'Đảm bảo mật độ cây trồng hợp lí, giúp cây sinh trưởng tốt.' },
        { key: 'D', text: 'Làm cho cây ngừng sinh trưởng.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 16,
      question: 'Làm cỏ, vun xới có tác dụng gì?',
      options: [
        { key: 'A', text: 'Làm tăng cỏ dại trong ruộng.' },
        { key: 'B', text: 'Làm đất bị nén chặt.' },
        { key: 'C', text: 'Làm cây thiếu chất dinh dưỡng.' },
        { key: 'D', text: 'Diệt cỏ dại, giúp đất tơi xốp và giữ cây đứng vững.' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 17,
      question: 'Tưới nước cho cây trồng nhằm mục đích gì?',
      options: [
        { key: 'A', text: 'Làm cho đất bị ngập úng.' },
        { key: 'B', text: 'Cung cấp nước giúp cây sinh trưởng và phát triển.' },
        { key: 'C', text: 'Làm giảm khả năng hấp thụ chất dinh dưỡng.' },
        { key: 'D', text: 'Làm cho cây nhanh bị héo.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 18,
      question: 'Tiêu nước cho cây trồng có tác dụng gì?',
      options: [
        { key: 'A', text: 'Chống ngập úng, tạo điều kiện thuận lợi cho cây sinh trưởng.' },
        { key: 'B', text: 'Làm tăng lượng nước trong đất.' },
        { key: 'C', text: 'Làm cho đất luôn bị ngập nước.' },
        { key: 'D', text: 'Giúp cây không cần tưới nước.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 19,
      question: 'Bón phân thúc được thực hiện nhằm mục đích gì?',
      options: [
        { key: 'A', text: 'Làm đất tơi xốp trước khi gieo hạt.' },
        { key: 'B', text: 'Tiêu diệt cỏ dại.' },
        { key: 'C', text: 'Cung cấp thêm chất dinh dưỡng cho cây trong quá trình sinh trưởng, phát triển.' },
        { key: 'D', text: 'Làm giảm năng suất cây trồng.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 20,
      question: 'Mục đích chính của việc phòng trừ sâu, bệnh hại cây trồng là gì?',
      options: [
        { key: 'A', text: 'Làm tăng số lượng sâu bệnh.' },
        { key: 'B', text: 'Làm cây chậm phát triển.' },
        { key: 'C', text: 'Làm giảm chất lượng nông sản.' },
        { key: 'D', text: 'Ngăn ngừa, hạn chế tác hại của sâu, bệnh và bảo vệ năng suất cây trồng.' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 21,
      question: 'Biện pháp nào sau đây là biện pháp phòng trừ sâu, bệnh hại bằng thủ công?',
      options: [
        { key: 'A', text: 'Sử dụng thuốc bảo vệ thực vật.' },
        { key: 'B', text: 'Bắt sâu, ngắt bỏ lá bị bệnh.' },
        { key: 'C', text: 'Sử dụng máy phun thuốc tự động.' },
        { key: 'D', text: 'Bón phân hóa học.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 22,
      question: 'Mục đích của việc thu hoạch sản phẩm trồng trọt là gì?',
      options: [
        { key: 'A', text: 'Thu được sản phẩm đạt năng suất, chất lượng và giá trị sử dụng cao.' },
        { key: 'B', text: 'Làm giảm chất lượng nông sản.' },
        { key: 'C', text: 'Làm cây tiếp tục sinh trưởng.' },
        { key: 'D', text: 'Làm tăng sâu bệnh trên cây.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 23,
      question: 'Yêu cầu khi thu hoạch sản phẩm trồng trọt là gì?',
      options: [
        { key: 'A', text: 'Thu hoạch càng muộn càng tốt.' },
        { key: 'B', text: 'Thu hoạch khi cây còn quá non.' },
        { key: 'C', text: 'Thu hoạch đúng thời điểm, nhanh gọn và cẩn thận.' },
        { key: 'D', text: 'Thu hoạch không cần quan tâm đến chất lượng sản phẩm.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 24,
      question: 'Phương pháp nào sau đây là phương pháp thu hoạch sản phẩm trồng trọt?',
      options: [
        { key: 'A', text: 'Cày, bừa, lên luống.' },
        { key: 'B', text: 'Tưới nước, bón phân, vun xới.' },
        { key: 'C', text: 'Giâm cành, chiết cành, ghép.' },
        { key: 'D', text: 'Hái, nhổ, đào, cắt.' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 25,
      question: 'Có những phương pháp nhân giống cây trồng vô tính phổ biến nào?',
      options: [
        { key: 'A', text: 'Gieo hạt, cày đất, bón phân.' },
        { key: 'B', text: 'Giâm cành, ghép, chiết cành.' },
        { key: 'C', text: 'Tưới nước, làm cỏ, vun xới.' },
        { key: 'D', text: 'Hái quả, nhổ cây, đào củ.' },
      ],
      correctAnswer: 'B',
    },
  ],
  essay: [],
};

// ==========================================
// CÔNG NGHỆ 8 - ÔN THI CUỐI KÌ (25 CÂU TRẮC NGHIỆM)
// ==========================================
export const GRADE_8_EXAM: GradeExamSet = {
  grade: 8,
  title: 'Công Nghệ 8 - Ôn Thi Cuối Kì',
  subTitle: 'Bản vẽ kĩ thuật · Vật liệu cơ khí · Truyền chuyển động · Gia công cơ khí',
  multipleChoice: [
    {
      id: 1,
      question: 'Theo tiêu chuẩn trình bày bản vẽ kĩ thuật, khổ giấy A4 có kích thước nào sau đây?',
      options: [
        { key: 'A', text: '297 × 420 mm.' },
        { key: 'B', text: '210 × 297 mm.' },
        { key: 'C', text: '148 × 210 mm.' },
        { key: 'D', text: '420 × 594 mm.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 2,
      question: 'Tỉ lệ bản vẽ là gì?',
      options: [
        { key: 'A', text: 'Tỉ số giữa kích thước đo trên bản vẽ và kích thước thực tế của vật thể.' },
        { key: 'B', text: 'Tỉ số giữa chiều dài và chiều rộng của vật thể.' },
        { key: 'C', text: 'Kích thước thực tế của vật thể.' },
        { key: 'D', text: 'Khoảng cách giữa các đường nét trên bản vẽ.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 3,
      question: 'Nét liền đậm thường được dùng để biểu diễn nội dung nào?',
      options: [
        { key: 'A', text: 'Đường tâm, trục đối xứng.' },
        { key: 'B', text: 'Đường bao khuất.' },
        { key: 'C', text: 'Đường bao thấy, cạnh thấy.' },
        { key: 'D', text: 'Đường kích thước.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 4,
      question: 'Khi ghi kích thước trên bản vẽ kĩ thuật, chữ số kích thước thể hiện điều gì?',
      options: [
        { key: 'A', text: 'Kích thước thực của vật thể.' },
        { key: 'B', text: 'Kích thước trên bản vẽ đã thu nhỏ.' },
        { key: 'C', text: 'Tỉ lệ của bản vẽ.' },
        { key: 'D', text: 'Số lượng vật thể.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 5,
      question: 'Bản vẽ chi tiết dùng để làm gì?',
      options: [
        { key: 'A', text: 'Dùng để lắp ráp sản phẩm.' },
        { key: 'B', text: 'Dùng để chế tạo và kiểm tra chi tiết.' },
        { key: 'C', text: 'Dùng để xây dựng nhà ở.' },
        { key: 'D', text: 'Dùng để trang trí sản phẩm.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 6,
      question: 'Bản vẽ chi tiết gồm những nội dung chính nào?',
      options: [
        { key: 'A', text: 'Khung tên, hình biểu diễn, kích thước, yêu cầu kĩ thuật.' },
        { key: 'B', text: 'Khung tên, bảng kê, hình biểu diễn, kích thước.' },
        { key: 'C', text: 'Hình biểu diễn, bảng kê, yêu cầu kĩ thuật.' },
        { key: 'D', text: 'Khung tên, sơ đồ lắp đặt, kích thước.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 7,
      question: 'Khi đọc bản vẽ chi tiết, nội dung nào thường được đọc đầu tiên?',
      options: [
        { key: 'A', text: 'Kích thước.' },
        { key: 'B', text: 'Yêu cầu kĩ thuật.' },
        { key: 'C', text: 'Khung tên.' },
        { key: 'D', text: 'Hình biểu diễn.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 8,
      question: 'Bản vẽ lắp dùng để làm gì?',
      options: [
        { key: 'A', text: 'Chế tạo từng chi tiết riêng lẻ.' },
        { key: 'B', text: 'Lắp ráp và kiểm tra sản phẩm.' },
        { key: 'C', text: 'Xây dựng nhà ở.' },
        { key: 'D', text: 'Trang trí sản phẩm.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 9,
      question: 'Nội dung nào sau đây có trong bản vẽ lắp?',
      options: [
        { key: 'A', text: 'Khung tên, bảng kê, hình biểu diễn, kích thước.' },
        { key: 'B', text: 'Khung tên, yêu cầu kĩ thuật, vật liệu xây dựng.' },
        { key: 'C', text: 'Bảng kê, sơ đồ điện, hình biểu diễn.' },
        { key: 'D', text: 'Khung tên, hình biểu diễn, yêu cầu bảo quản.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 10,
      question: 'Bảng kê trong bản vẽ lắp có tác dụng gì?',
      options: [
        { key: 'A', text: 'Thể hiện kích thước chung của sản phẩm.' },
        { key: 'B', text: 'Cho biết số thứ tự, tên gọi chi tiết, số lượng, vật liệu.' },
        { key: 'C', text: 'Thể hiện hình dạng bên ngoài của sản phẩm.' },
        { key: 'D', text: 'Cho biết vật liệu xây dựng sản phẩm.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 11,
      question: 'Khi đọc bản vẽ lắp, sau khi đọc khung tên và bảng kê, cần đọc nội dung nào?',
      options: [
        { key: 'A', text: 'Yêu cầu kĩ thuật.' },
        { key: 'B', text: 'Kích thước.' },
        { key: 'C', text: 'Hình biểu diễn.' },
        { key: 'D', text: 'Vật liệu chế tạo.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 12,
      question: 'Bản vẽ nhà dùng để làm gì?',
      options: [
        { key: 'A', text: 'Thiết kế, thi công và sử dụng ngôi nhà.' },
        { key: 'B', text: 'Chế tạo máy móc.' },
        { key: 'C', text: 'Lắp ráp các chi tiết cơ khí.' },
        { key: 'D', text: 'Sửa chữa dụng cụ gia đình.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 13,
      question: 'Bản vẽ nhà thường có những hình biểu diễn nào?',
      options: [
        { key: 'A', text: 'Hình chiếu đứng, hình chiếu cạnh, hình chiếu bằng.' },
        { key: 'B', text: 'Mặt bằng, mặt đứng, mặt cắt.' },
        { key: 'C', text: 'Hình chiếu trục đo, hình chiếu cạnh.' },
        { key: 'D', text: 'Hình cắt, hình chiếu trục đo, sơ đồ điện.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 14,
      question: 'Hình biểu diễn quan trọng nhất của bản vẽ nhà, thể hiện cách bố trí các phòng và đồ đạc là hình nào?',
      options: [
        { key: 'A', text: 'Mặt đứng.' },
        { key: 'B', text: 'Mặt cắt.' },
        { key: 'C', text: 'Mặt bằng.' },
        { key: 'D', text: 'Hình chiếu cạnh.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 15,
      question: 'Khi đọc bản vẽ nhà, sau khi đọc khung tên, cần đọc nội dung nào?',
      options: [
        { key: 'A', text: 'Hình biểu diễn.' },
        { key: 'B', text: 'Yêu cầu kĩ thuật.' },
        { key: 'C', text: 'Bảng kê.' },
        { key: 'D', text: 'Vật liệu chế tạo.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 16,
      question: 'Thành phần chủ yếu của kim loại đen là gì?',
      options: [
        { key: 'A', text: 'Đồng và kẽm.' },
        { key: 'B', text: 'Sắt và carbon.' },
        { key: 'C', text: 'Nhôm và đồng.' },
        { key: 'D', text: 'Chì và thiếc.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 17,
      question: 'Dựa vào tỉ lệ carbon, kim loại đen được chia thành hai loại chính nào?',
      options: [
        { key: 'A', text: 'Đồng và nhôm.' },
        { key: 'B', text: 'Thép và gang.' },
        { key: 'C', text: 'Sắt và đồng.' },
        { key: 'D', text: 'Gang và nhôm.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 18,
      question: 'Vật liệu phi kim loại thường dùng trong cơ khí là gì?',
      options: [
        { key: 'A', text: 'Gang và thép.' },
        { key: 'B', text: 'Đồng và nhôm.' },
        { key: 'C', text: 'Chất dẻo và cao su.' },
        { key: 'D', text: 'Sắt và thép.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 19,
      question: 'Bộ truyền động ma sát truyền chuyển động nhờ yếu tố nào?',
      options: [
        { key: 'A', text: 'Sự ăn khớp của các bánh răng.' },
        { key: 'B', text: 'Lực ma sát giữa các bề mặt tiếp xúc.' },
        { key: 'C', text: 'Sự liên kết bằng bu lông.' },
        { key: 'D', text: 'Lực đàn hồi của lò xo.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 20,
      question: 'Bộ truyền động ăn khớp gồm những loại nào?',
      options: [
        { key: 'A', text: 'Truyền động bánh răng và truyền động xích.' },
        { key: 'B', text: 'Truyền động đai và truyền động ma sát.' },
        { key: 'C', text: 'Truyền động bánh đà và truyền động đai.' },
        { key: 'D', text: 'Truyền động ma sát và truyền động lò xo.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 21,
      question: 'Trong bộ truyền động xích, những bộ phận nào phối hợp với nhau để truyền chuyển động?',
      options: [
        { key: 'A', text: 'Dây đai và bánh đai.' },
        { key: 'B', text: 'Hai bánh ma sát.' },
        { key: 'C', text: 'Xích và đĩa xích.' },
        { key: 'D', text: 'Trục vít và bánh vít.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 22,
      question: 'Trong bộ truyền động bánh răng, hai bánh răng truyền chuyển động cho nhau nhờ bộ phận nào?',
      options: [
        { key: 'A', text: 'Dây đai.' },
        { key: 'B', text: 'Các răng ăn khớp với nhau.' },
        { key: 'C', text: 'Lực ma sát giữa hai mặt phẳng.' },
        { key: 'D', text: 'Dây xích.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 23,
      question: 'Dụng cụ nào sau đây dùng để lấy dấu trên phôi?',
      options: [
        { key: 'A', text: 'Búa.' },
        { key: 'B', text: 'Mũi vạch.' },
        { key: 'C', text: 'Cưa.' },
        { key: 'D', text: 'Dũa.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 24,
      question: 'Dụng cụ nào thường dùng để cắt kim loại bằng phương pháp thủ công?',
      options: [
        { key: 'A', text: 'Cưa kim loại.' },
        { key: 'B', text: 'Búa.' },
        { key: 'C', text: 'Thước lá.' },
        { key: 'D', text: 'Mũi vạch.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 25,
      question: 'Dụng cụ nào được sử dụng để làm nhẵn bề mặt và sửa kích thước của chi tiết?',
      options: [
        { key: 'A', text: 'Đục.' },
        { key: 'B', text: 'Búa.' },
        { key: 'C', text: 'Dũa.' },
        { key: 'D', text: 'Cưa.' },
      ],
      correctAnswer: 'C',
    },
  ],
  essay: [],
};

// ==========================================
// CÔNG NGHỆ 9 - ÔN THI CUỐI KÌ (25 CÂU TRẮC NGHIỆM)
// ==========================================
export const GRADE_9_EXAM: GradeExamSet = {
  grade: 9,
  title: 'Công Nghệ 9 - Ôn Thi Cuối Kì',
  subTitle: 'Thiết bị đóng cắt & lấy điện · Dụng cụ đo điện · Định hướng nghề nghiệp',
  multipleChoice: [
    {
      id: 1,
      question: 'Chức năng chính của công tắc điện là gì?',
      options: [
        { key: 'A', text: 'Đo cường độ dòng điện.' },
        { key: 'B', text: 'Đóng, cắt dòng điện trong mạch điện.' },
        { key: 'C', text: 'Bảo vệ mạch điện khi quá tải.' },
        { key: 'D', text: 'Đo điện năng tiêu thụ.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 2,
      question: 'Công tắc điện có cấu tạo gồm những bộ phận nào?',
      options: [
        { key: 'A', text: 'Nút bật tắt, dây điện.' },
        { key: 'B', text: 'Cực nối điện, nút bấm.' },
        { key: 'C', text: 'Nút bật tắt, vỏ, các cực nối điện.' },
        { key: 'D', text: 'Đế công tắc, vỏ nhựa.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 3,
      question: 'Cầu dao điện có chức năng chính nào sau đây?',
      options: [
        { key: 'A', text: 'Đóng, cắt nguồn điện bằng tay.' },
        { key: 'B', text: 'Đo điện áp trong mạch.' },
        { key: 'C', text: 'Tự động điều chỉnh điện áp.' },
        { key: 'D', text: 'Đo điện năng tiêu thụ.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 4,
      question: 'Bộ phận nào của cầu dao dùng để đóng, cắt mạch điện?',
      options: [
        { key: 'A', text: 'Vỏ cầu dao.' },
        { key: 'B', text: 'Các cực nối điện.' },
        { key: 'C', text: 'Đế cách điện.' },
        { key: 'D', text: 'Cần đóng cắt.' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 5,
      question: 'Aptomat (CB) có chức năng nào sau đây?',
      options: [
        { key: 'A', text: 'Chỉ dùng để bật, tắt đèn.' },
        { key: 'B', text: 'Đóng cắt và tự động bảo vệ mạch điện khi có sự cố.' },
        { key: 'C', text: 'Đo điện năng tiêu thụ.' },
        { key: 'D', text: 'Chuyển đổi dòng điện xoay chiều thành một chiều.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 6,
      question: 'Aptomat thường tự động ngắt mạch khi xảy ra trường hợp nào?',
      options: [
        { key: 'A', text: 'Điện áp ổn định.' },
        { key: 'B', text: 'Thiết bị hoạt động bình thường.' },
        { key: 'C', text: 'Quá tải hoặc ngắn mạch.' },
        { key: 'D', text: 'Người sử dụng bật công tắc đèn.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 7,
      question: 'Thiết bị nào sau đây được dùng để lấy điện từ mạng điện đến các đồ dùng điện?',
      options: [
        { key: 'A', text: 'Công tắc điện.' },
        { key: 'B', text: 'Cầu dao.' },
        { key: 'C', text: 'Aptomat.' },
        { key: 'D', text: 'Ổ cắm điện.' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 8,
      question: 'Bộ phận nào của ổ cắm điện có nhiệm vụ tiếp xúc với chốt phích cắm?',
      options: [
        { key: 'A', text: 'Vỏ cách điện.' },
        { key: 'B', text: 'Cực tiếp điện.' },
        { key: 'C', text: 'Đế ổ cắm.' },
        { key: 'D', text: 'Nắp ổ cắm.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 9,
      question: 'Chức năng chính của phích cắm điện là gì?',
      options: [
        { key: 'A', text: 'Kết nối đồ dùng điện với nguồn điện qua ổ cắm.' },
        { key: 'B', text: 'Bảo vệ mạch điện khi quá tải.' },
        { key: 'C', text: 'Đóng cắt toàn bộ mạng điện.' },
        { key: 'D', text: 'Đo điện áp nguồn điện.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 10,
      question: 'Bộ phận nào của phích cắm điện trực tiếp tiếp xúc với cực tiếp điện của ổ cắm?',
      options: [
        { key: 'A', text: 'Vỏ phích cắm.' },
        { key: 'B', text: 'Đế phích cắm.' },
        { key: 'C', text: 'Chốt tiếp điện.' },
        { key: 'D', text: 'Nắp phích cắm.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 11,
      question: 'Đồng hồ vạn năng có chức năng chính nào sau đây?',
      options: [
        { key: 'A', text: 'Chỉ đo điện năng tiêu thụ.' },
        { key: 'B', text: 'Đo nhiều đại lượng điện như điện áp, dòng điện, điện trở.' },
        { key: 'C', text: 'Chỉ đo nhiệt độ.' },
        { key: 'D', text: 'Chỉ đo công suất cơ học.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 12,
      question: 'Khi đo điện áp bằng đồng hồ vạn năng, cần mắc đồng hồ như thế nào với phần mạch cần đo?',
      options: [
        { key: 'A', text: 'Mắc nối tiếp.' },
        { key: 'B', text: 'Mắc song song.' },
        { key: 'C', text: 'Mắc tùy ý.' },
        { key: 'D', text: 'Không cần kết nối với mạch.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 13,
      question: 'Khi đo điện trở bằng đồng hồ vạn năng, cần thực hiện điều gì?',
      options: [
        { key: 'A', text: 'Đo khi mạch đang có điện.' },
        { key: 'B', text: 'Đặt hai que đo vào hai cực nguồn điện.' },
        { key: 'C', text: 'Ngắt nguồn điện khỏi mạch cần đo.' },
        { key: 'D', text: 'Chỉ cần bật công tắc điện.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 14,
      question: 'Ampe kìm được sử dụng chủ yếu để làm gì?',
      options: [
        { key: 'A', text: 'Đo cường độ dòng điện.' },
        { key: 'B', text: 'Đo điện năng tiêu thụ.' },
        { key: 'C', text: 'Đo chiều dài dây dẫn.' },
        { key: 'D', text: 'Đo nhiệt độ thiết bị.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 15,
      question: 'Khi sử dụng ampe kìm để đo dòng điện, cần kẹp bộ phận nào?',
      options: [
        { key: 'A', text: 'Toàn bộ dây dẫn của mạch.' },
        { key: 'B', text: 'Một dây dẫn cần đo.' },
        { key: 'C', text: 'Vỏ cách điện của ổ cắm.' },
        { key: 'D', text: 'Cả hai dây nguồn cùng lúc.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 16,
      question: 'Công tơ điện có chức năng chính là gì?',
      options: [
        { key: 'A', text: 'Đo điện áp.' },
        { key: 'B', text: 'Đo điện trở.' },
        { key: 'C', text: 'Đo điện năng tiêu thụ.' },
        { key: 'D', text: 'Đo cường độ dòng điện tức thời.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 17,
      question: 'Đơn vị thường dùng để tính điện năng tiêu thụ trên công tơ điện là gì?',
      options: [
        { key: 'A', text: 'Vôn (V).' },
        { key: 'B', text: 'Ampe (A).' },
        { key: 'C', text: 'Ôm (Ω).' },
        { key: 'D', text: 'Kilôoát giờ (kWh).' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 18,
      question: 'Việc lựa chọn đúng nghề nghiệp có ý nghĩa gì đối với bản thân người lao động?',
      options: [
        { key: 'A', text: 'Giúp phát huy năng lực, sở trường và tạo thu nhập ổn định.' },
        { key: 'B', text: 'Không cần phải học tập thêm.' },
        { key: 'C', text: 'Đảm bảo không gặp khó khăn trong công việc.' },
        { key: 'D', text: 'Có thể làm mọi nghề mà không cần đào tạo.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 19,
      question: 'Việc lựa chọn đúng nghề nghiệp có ý nghĩa gì đối với gia đình và xã hội?',
      options: [
        { key: 'A', text: 'Làm tăng chi phí đào tạo không cần thiết.' },
        { key: 'B', text: 'Giúp gia đình ổn định kinh tế, xã hội sử dụng hiệu quả nguồn nhân lực.' },
        { key: 'C', text: 'Làm giảm nhu cầu lao động.' },
        { key: 'D', text: 'Hạn chế sự phát triển của sản xuất.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 20,
      question: 'Đặc điểm chung của các ngành nghề trong lĩnh vực kĩ thuật, công nghệ là gì?',
      options: [
        { key: 'A', text: 'Chủ yếu làm việc trong lĩnh vực nghệ thuật.' },
        { key: 'B', text: 'Không cần sử dụng máy móc, thiết bị.' },
        { key: 'C', text: 'Gắn với thiết kế, chế tạo, vận hành, bảo dưỡng và sửa chữa kĩ thuật.' },
        { key: 'D', text: 'Chỉ làm việc trong lĩnh vực nông nghiệp.' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 21,
      question: 'Người lao động trong lĩnh vực kĩ thuật, công nghệ cần có yêu cầu nào sau đây?',
      options: [
        { key: 'A', text: 'Chỉ cần có sức khỏe tốt.' },
        { key: 'B', text: 'Không cần kiến thức chuyên môn.' },
        { key: 'C', text: 'Chỉ cần có khả năng giao tiếp.' },
        { key: 'D', text: 'Có kiến thức chuyên môn, kĩ năng nghề nghiệp, sức khỏe và ý thức kỉ luật.' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 22,
      question: 'Có những thời điểm phân luồng chính nào học sinh có thể lựa chọn nghề nghiệp trong hệ thống giáo dục quốc dân?',
      options: [
        { key: 'A', text: 'Sau khi tốt nghiệp tiểu học và đại học.' },
        { key: 'B', text: 'Sau khi tốt nghiệp THCS và THPT.' },
        { key: 'C', text: 'Sau khi tốt nghiệp THPT và sau đại học.' },
        { key: 'D', text: 'Sau khi tốt nghiệp tiểu học và THCS.' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 23,
      question: 'Yếu tố nào sau đây ảnh hưởng đến thị trường lao động?',
      options: [
        { key: 'A', text: 'Sự phát triển của khoa học, công nghệ.' },
        { key: 'B', text: 'Nhu cầu sử dụng lao động của doanh nghiệp.' },
        { key: 'C', text: 'Trình độ và chất lượng nguồn lao động.' },
        { key: 'D', text: 'Cả A, B và C.' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 24,
      question: 'Vai trò của thị trường lao động trong việc định hướng nghề nghiệp là gì?',
      options: [
        { key: 'A', text: 'Cung cấp thông tin về nhu cầu tuyển dụng và xu hướng nghề nghiệp.' },
        { key: 'B', text: 'Quyết định nghề nghiệp thay cho học sinh.' },
        { key: 'C', text: 'Đảm bảo mọi người đều có việc làm.' },
        { key: 'D', text: 'Loại bỏ sự cạnh tranh trong tuyển dụng.' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 25,
      question: 'Vấn đề cơ bản của thị trường lao động Việt Nam hiện nay là gì?',
      options: [
        { key: 'A', text: 'Chất lượng lao động luôn ở mức cao.' },
        { key: 'B', text: 'Nhu cầu tuyển dụng không thay đổi.' },
        { key: 'C', text: 'Chất lượng lao động còn thấp, cung lao động lớn hơn cầu lao động và xu hướng tuyển dụng lao động có trình độ, kinh nghiệm.' },
        { key: 'D', text: 'Không có sự chênh lệch lao động giữa các vùng.' },
      ],
      correctAnswer: 'C',
    },
  ],
  essay: [],
};

// ==========================================
// TIN HỌC 11 - ÔN THI CUỐI KÌ (35 CÂU TRẮC NGHIỆM)
// ==========================================
export const GRADE_11_EXAM: GradeExamSet = {
  grade: 11,
  title: 'Tin Học 11 - Ôn Thi Cuối Kì',
  subTitle: 'Hệ điều hành · Phần mềm nguồn mở · Phần cứng & Nhị phân · Internet & GIMP',
  multipleChoice: [
    {
      id: 1,
      question: 'Chức năng cơ bản của hệ điều hành là gì?',
      options: [
        { key: 'A', text: 'Quản lí tài nguyên máy tính' },
        { key: 'B', text: 'Thiết kế poster' },
        { key: 'C', text: 'Soạn bài trình chiếu' },
        { key: 'D', text: 'Chỉnh sửa ảnh' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 2,
      question: 'Hệ điều hành nào thường được sử dụng trên iPhone?',
      options: [
        { key: 'A', text: 'Windows' },
        { key: 'B', text: 'iOS' },
        { key: 'C', text: 'Ubuntu' },
        { key: 'D', text: 'Android' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 3,
      question: 'Phần mềm nào thuộc nhóm phần mềm hệ thống?',
      options: [
        { key: 'A', text: 'GIMP' },
        { key: 'B', text: 'Google Docs' },
        { key: 'C', text: 'Windows' },
        { key: 'D', text: 'PowerPoint' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 4,
      question: 'Trong Windows, tổ hợp phím nào dùng để sao chép tệp đã chọn?',
      options: [
        { key: 'A', text: 'Ctrl+X' },
        { key: 'B', text: 'Ctrl+V' },
        { key: 'C', text: 'Ctrl+Z' },
        { key: 'D', text: 'Ctrl+C' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 5,
      question: 'Muốn tổ chức các tệp theo từng môn học, nên làm gì?',
      options: [
        { key: 'A', text: 'Tạo thư mục riêng cho từng môn' },
        { key: 'B', text: 'Đổi mọi tệp thành cùng một tên' },
        { key: 'C', text: 'Xóa phần mở rộng' },
        { key: 'D', text: 'Đưa tất cả vào thùng rác' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 6,
      question: 'Khi muốn khôi phục tệp vừa xóa vào Recycle Bin, chọn lệnh nào?',
      options: [
        { key: 'A', text: 'Rename' },
        { key: 'B', text: 'Restore' },
        { key: 'C', text: 'Copy' },
        { key: 'D', text: 'Properties' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 7,
      question: 'Đặc điểm của phần mềm nguồn mở là gì?',
      options: [
        { key: 'A', text: 'Luôn phải trả phí' },
        { key: 'B', text: 'Không có giấy phép' },
        { key: 'C', text: 'Cho phép tiếp cận và sửa mã nguồn theo giấy phép' },
        { key: 'D', text: 'Không được phân phối lại trong mọi trường hợp' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 8,
      question: 'Phần mềm nào sau đây có mã nguồn mở?',
      options: [
        { key: 'A', text: 'Microsoft Word' },
        { key: 'B', text: 'Adobe Photoshop' },
        { key: 'C', text: 'Microsoft Windows' },
        { key: 'D', text: 'GIMP' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 9,
      question: 'Ưu điểm của ứng dụng trực tuyến là gì?',
      options: [
        { key: 'A', text: 'Có thể sử dụng qua trình duyệt trên nhiều thiết bị phù hợp' },
        { key: 'B', text: 'Không bao giờ cần Internet' },
        { key: 'C', text: 'Không có rủi ro bảo mật' },
        { key: 'D', text: 'Luôn hoạt động nhanh hơn phần mềm cài đặt' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 10,
      question: 'Bộ phận thực hiện các lệnh và xử lí dữ liệu là gì?',
      options: [
        { key: 'A', text: 'RAM' },
        { key: 'B', text: 'CPU' },
        { key: 'C', text: 'Màn hình' },
        { key: 'D', text: 'Ổ cứng' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 11,
      question: 'Dữ liệu trong RAM thông thường sẽ thế nào khi mất điện?',
      options: [
        { key: 'A', text: 'Tự in ra giấy' },
        { key: 'B', text: 'Luôn được giữ nguyên' },
        { key: 'C', text: 'Bị mất' },
        { key: 'D', text: 'Tự chuyển vào ROM' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 12,
      question: 'Số nhị phân 101101 có giá trị thập phân bằng bao nhiêu?',
      options: [
        { key: 'A', text: '41' },
        { key: 'B', text: '43' },
        { key: 'C', text: '44' },
        { key: 'D', text: '45' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 13,
      question: 'Kết quả phép cộng nhị phân 1011 + 110 là gì?',
      options: [
        { key: 'A', text: '10001' },
        { key: 'B', text: '1111' },
        { key: 'C', text: '10101' },
        { key: 'D', text: '10011' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 14,
      question: 'Mạch AND cho kết quả 1 khi nào?',
      options: [
        { key: 'A', text: 'Ít nhất một đầu vào bằng 1' },
        { key: 'B', text: 'Cả hai đầu vào bằng 1' },
        { key: 'C', text: 'Cả hai đầu vào bằng 0' },
        { key: 'D', text: 'Hai đầu vào khác nhau' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 15,
      question: 'Thiết bị nào có chức năng đưa hình ảnh vào máy tính?',
      options: [
        { key: 'A', text: 'Máy chiếu' },
        { key: 'B', text: 'Loa' },
        { key: 'C', text: 'Máy quét' },
        { key: 'D', text: 'Máy in' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 16,
      question: 'Thông số 1920 × 1080 của màn hình biểu thị điều gì?',
      options: [
        { key: 'A', text: 'Kích thước đường chéo' },
        { key: 'B', text: 'Tần số quét' },
        { key: 'C', text: 'Độ sáng' },
        { key: 'D', text: 'Độ phân giải' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 17,
      question: 'Cổng HDMI thường dùng để truyền tín hiệu gì?',
      options: [
        { key: 'A', text: 'Hình ảnh và âm thanh số' },
        { key: 'B', text: 'Chỉ dữ liệu bàn phím' },
        { key: 'C', text: 'Chỉ nguồn điện' },
        { key: 'D', text: 'Chỉ tín hiệu chuột' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 18,
      question: 'Dịch vụ nào hỗ trợ lưu trữ tệp trực tuyến?',
      options: [
        { key: 'A', text: 'Paint' },
        { key: 'B', text: 'Google Drive' },
        { key: 'C', text: 'Calculator' },
        { key: 'D', text: 'Notepad' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 19,
      question: 'Muốn bạn chỉ đọc tài liệu trên Google Drive, nên cấp quyền nào?',
      options: [
        { key: 'A', text: 'Editor' },
        { key: 'B', text: 'Owner' },
        { key: 'C', text: 'Viewer' },
        { key: 'D', text: 'Commenter' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 20,
      question: 'Khi làm bài nhóm, muốn các thành viên cùng sửa tài liệu, nên cấp quyền nào cho họ?',
      options: [
        { key: 'A', text: 'Viewer' },
        { key: 'B', text: 'Không cấp quyền' },
        { key: 'C', text: 'Commenter' },
        { key: 'D', text: 'Editor' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 21,
      question: 'Muốn tìm chính xác cụm từ an toàn mạng, nên nhập gì?',
      options: [
        { key: 'A', text: '"an toàn mạng"' },
        { key: 'B', text: 'an + toàn + mạng bất kỳ' },
        { key: 'C', text: 'Chỉ từ mạng' },
        { key: 'D', text: 'Một địa chỉ email' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 22,
      question: 'Cú pháp nào giúp tìm tài liệu PDF về hệ điều hành?',
      options: [
        { key: 'A', text: 'hệ điều hành site:pdf' },
        { key: 'B', text: 'hệ điều hành filetype:pdf' },
        { key: 'C', text: 'hệ điều hành @pdf' },
        { key: 'D', text: 'hệ điều hành #pdf' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 23,
      question: 'Khi tìm thông tin phục vụ học tập, nên ưu tiên nguồn nào?',
      options: [
        { key: 'A', text: 'Bài đăng không rõ tác giả' },
        { key: 'B', text: 'Tin đồn trên mạng' },
        { key: 'C', text: 'Trang chính thức có thông tin kiểm chứng được' },
        { key: 'D', text: 'Quảng cáo giật gân' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 24,
      question: 'Trong Gmail, nhãn (label) có tác dụng gì?',
      options: [
        { key: 'A', text: 'Xóa tài khoản' },
        { key: 'B', text: 'Tăng dung lượng RAM' },
        { key: 'C', text: 'Đổi mật khẩu' },
        { key: 'D', text: 'Phân loại và tổ chức thư' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 25,
      question: 'Muốn tìm thư Gmail có tệp đính kèm, có thể dùng cú pháp nào?',
      options: [
        { key: 'A', text: 'has:attachment' },
        { key: 'B', text: 'is:photo' },
        { key: 'C', text: 'file:all' },
        { key: 'D', text: 'label:internet' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 26,
      question: 'Khi đăng bài chỉ muốn bạn bè xem, nên làm gì?',
      options: [
        { key: 'A', text: 'Đặt chế độ công khai' },
        { key: 'B', text: 'Chọn đối tượng xem là bạn bè' },
        { key: 'C', text: 'Chia sẻ mật khẩu' },
        { key: 'D', text: 'Tắt toàn bộ bảo mật' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 27,
      question: 'Nhận được tin nhắn yêu cầu chuyển tiền gấp từ tài khoản của bạn, nên làm gì?',
      options: [
        { key: 'A', text: 'Chuyển ngay' },
        { key: 'B', text: 'Gửi mã OTP' },
        { key: 'C', text: 'Liên hệ qua kênh đáng tin cậy để xác minh' },
        { key: 'D', text: 'Đăng công khai thông tin ngân hàng' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 28,
      question: 'Biện pháp nào tăng bảo mật tài khoản?',
      options: [
        { key: 'A', text: 'Dùng chung mật khẩu' },
        { key: 'B', text: 'Công khai mã OTP' },
        { key: 'C', text: 'Dùng ngày sinh làm mật khẩu' },
        { key: 'D', text: 'Bật xác thực hai yếu tố' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 29,
      question: 'Khi bị quấy rối trên mạng, học sinh nên làm gì?',
      options: [
        { key: 'A', text: 'Lưu bằng chứng, chặn và báo người đáng tin cậy' },
        { key: 'B', text: 'Đáp trả bằng lời xúc phạm' },
        { key: 'C', text: 'Công khai địa chỉ nhà' },
        { key: 'D', text: 'Gửi mật khẩu cho người quấy rối' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 30,
      question: 'GIMP là phần mềm dùng chủ yếu để làm gì?',
      options: [
        { key: 'A', text: 'Quản lí cơ sở dữ liệu' },
        { key: 'B', text: 'Chỉnh sửa ảnh' },
        { key: 'C', text: 'Lập bảng tính' },
        { key: 'D', text: 'Quét virus' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 31,
      question: 'Định dạng dự án gốc của GIMP giúp lưu các lớp ảnh là gì?',
      options: [
        { key: 'A', text: 'JPG' },
        { key: 'B', text: 'MP3' },
        { key: 'C', text: 'XCF' },
        { key: 'D', text: 'TXT' },
      ],
      correctAnswer: 'C',
    },
    {
      id: 32,
      question: 'Muốn tạo tệp ảnh PNG từ dự án GIMP, nên sử dụng chức năng nào?',
      options: [
        { key: 'A', text: 'Open' },
        { key: 'B', text: 'Undo' },
        { key: 'C', text: 'New' },
        { key: 'D', text: 'Export As' },
      ],
      correctAnswer: 'D',
    },
    {
      id: 33,
      question: 'Công cụ Rectangle Select dùng để làm gì?',
      options: [
        { key: 'A', text: 'Tạo vùng chọn hình chữ nhật' },
        { key: 'B', text: 'Xoay toàn bộ ảnh' },
        { key: 'C', text: 'Tăng độ sáng' },
        { key: 'D', text: 'Vẽ đường cong' },
      ],
      correctAnswer: 'A',
    },
    {
      id: 34,
      question: 'Muốn chọn vùng có hình dạng bất kì bằng cách vạch đường bao, dùng công cụ nào?',
      options: [
        { key: 'A', text: 'Ellipse Select' },
        { key: 'B', text: 'Free Select' },
        { key: 'C', text: 'Zoom' },
        { key: 'D', text: 'Move' },
      ],
      correctAnswer: 'B',
    },
    {
      id: 35,
      question: 'Muốn làm ảnh tối trở nên sáng hơn, có thể dùng công cụ nào?',
      options: [
        { key: 'A', text: 'Crop' },
        { key: 'B', text: 'Text' },
        { key: 'C', text: 'Brightness-Contrast' },
        { key: 'D', text: 'Rotate' },
      ],
      correctAnswer: 'C',
    },
  ],
  essay: [],
};

export const ALL_EXAM_GRADES: ExamGradeLevel[] = [6, 7, 8, 9, 11];

export function getExamSubjectLabel(grade: ExamGradeLevel): string {
  return grade === 11 ? 'Tin học 11' : `Công nghệ ${grade}`;
}

export function getExamShortLabel(grade: ExamGradeLevel): string {
  return grade === 11 ? 'Tin học 11' : `Khối ${grade}`;
}

export function getStandardClassesForGrade(grade: ExamGradeLevel): string[] {
  const base = ['A1', 'A2', 'A3', 'A4', 'A5'].map((s) => `${grade}${s}`);
  if (grade === 11) {
    return [...base, '11D1', '11D2'];
  }
  return base;
}

export const ALL_GRADE_EXAMS: Record<ExamGradeLevel, GradeExamSet> = {
  6: GRADE_6_EXAM,
  7: GRADE_7_EXAM,
  8: GRADE_8_EXAM,
  9: GRADE_9_EXAM,
  11: GRADE_11_EXAM,
};
