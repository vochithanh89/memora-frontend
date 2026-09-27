// Loại từ để chọn khi thêm / sửa thẻ. Giá trị lưu bằng tiếng Anh (giống thư viện bộ từ mẫu
// và file CSV), nhãn hiển thị kèm tiếng Việt.
export const PARTS_OF_SPEECH = [
  { value: 'noun', label: 'danh từ' },
  { value: 'verb', label: 'động từ' },
  { value: 'adjective', label: 'tính từ' },
  { value: 'adverb', label: 'trạng từ' },
  { value: 'pronoun', label: 'đại từ' },
  { value: 'preposition', label: 'giới từ' },
  { value: 'conjunction', label: 'liên từ' },
  { value: 'determiner', label: 'từ hạn định' },
  { value: 'interjection', label: 'thán từ' },
  { value: 'number', label: 'số từ' },
  { value: 'phrasal verb', label: 'cụm động từ' },
  { value: 'idiom', label: 'thành ngữ' },
  { value: 'phrase', label: 'cụm từ' },
] as const
