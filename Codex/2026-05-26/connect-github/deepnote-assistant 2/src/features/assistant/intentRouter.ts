export type AssistantIntent =
  | 'calendar'
  | 'email'
  | 'screen'
  | 'webSearch'
  | 'news'
  | 'weather'
  | 'openUrl'
  | 'bookmarkList'
  | 'bookmarkAdd'
  | 'bookmarkRemove'
  | 'general';

const calendarKeywords = ['カレンダー', '予定'];
const emailKeywords = ['メール'];
const screenKeywords = ['画面'];
const webSearchKeywords = ['Web', 'web', '検索', '調べて', '調べる'];
const newsKeywords = ['ニュース'];
const weatherKeywords = ['天気'];
const bookmarkListKeywords = [
  '何を開ける',
  '開けるサイト',
  '登録済みブックマーク',
  'ブックマーク一覧',
  '使えるサイト一覧'
];
const bookmarkAddPrefixes = ['ブックマークに追加', 'bookmark add', 'サイト追加'];
const bookmarkRemovePrefixes = ['ブックマークから削除', 'bookmark remove', 'サイト削除'];
const urlPattern = /https?:\/\/\S+/i;
const openUrlPattern = /開(?:いて|く|けて)/;

export function classifyAssistantIntent(input: string): AssistantIntent {
  const normalizedInput = input.trim();
  const lowerInput = normalizedInput.toLowerCase();

  if (bookmarkAddPrefixes.some((prefix) => lowerInput.startsWith(prefix.toLowerCase()))) {
    return 'bookmarkAdd';
  }

  if (bookmarkRemovePrefixes.some((prefix) => lowerInput.startsWith(prefix.toLowerCase()))) {
    return 'bookmarkRemove';
  }

  if (bookmarkListKeywords.some((keyword) => normalizedInput.includes(keyword))) {
    return 'bookmarkList';
  }

  if (isOpenUrlRequest(normalizedInput)) {
    return 'openUrl';
  }

  if (calendarKeywords.some((keyword) => normalizedInput.includes(keyword))) {
    return 'calendar';
  }

  if (emailKeywords.some((keyword) => normalizedInput.includes(keyword))) {
    return 'email';
  }

  if (screenKeywords.some((keyword) => normalizedInput.includes(keyword))) {
    return 'screen';
  }

  if (weatherKeywords.some((keyword) => normalizedInput.includes(keyword))) {
    return 'weather';
  }

  if (webSearchKeywords.some((keyword) => normalizedInput.includes(keyword))) {
    return 'webSearch';
  }

  if (newsKeywords.some((keyword) => normalizedInput.includes(keyword))) {
    return 'news';
  }

  return 'general';
}

function isOpenUrlRequest(input: string): boolean {
  return urlPattern.test(input) || openUrlPattern.test(input);
}
