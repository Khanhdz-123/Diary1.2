export const EMOTIONS = {
  joy: {
    key: "joy",
    label: "Vui",
    color: "#D9A05B",
    rgb: "217, 160, 91",
    blurb: "Ánh sáng, niềm vui, sự phấn khởi",
  },
  calm: {
    key: "calm",
    label: "Bình yên",
    color: "#6B705C",
    rgb: "107, 112, 92",
    blurb: "Nhẹ nhàng, an yên, cân bằng",
  },
  love: {
    key: "love",
    label: "Yêu thương",
    color: "#B5675E",
    rgb: "181, 103, 94",
    blurb: "Gần gũi, trìu mến, biết ơn",
  },
  melancholy: {
    key: "melancholy",
    label: "Buồn",
    color: "#4A5D6E",
    rgb: "74, 93, 110",
    blurb: "Trầm tư, mất mát, hoài niệm",
  },
  anger: {
    key: "anger",
    label: "Giận",
    color: "#9C5B34",
    rgb: "156, 91, 52",
    blurb: "Bực bội, căng thẳng, tổn thương",
  },
};

export const EMOTION_KEYS = Object.keys(EMOTIONS);
export const EMOTION_ORDER = EMOTION_KEYS;

export const NEUTRAL = {
  key: "neutral",
  label: "Chưa rõ",
  color: "#2E2925",
  rgb: "46, 41, 37",
  blurb: "Chưa có cảm xúc được đọc",
};

export const getEmotion = (key) => EMOTIONS[key] || NEUTRAL;