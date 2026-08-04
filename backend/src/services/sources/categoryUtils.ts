export function classifyCategoryFromText(title: string, description: string, subjects: string[]): string {
  const text = [title, description, ...subjects].join(' ').toLowerCase();
  if (/true crime|murder|serial killer|killer|crime scene/.test(text)) return 'true_crime';
  if (/folklore|folktale|myth|ghost|haunted|supernatural|witch|legend/.test(text)) return 'folklore';
  if (/memoir|autobiography|my life|my story|personal essay/.test(text)) return 'memoir';
  if (/local legend|urban legend/.test(text)) return 'local_legends';
  if (/history|historical/.test(text) || subjects.some(s => /history/i.test(s))) return 'history';
  if (/novel|fiction|story|tale|thriller|mystery/.test(text) || subjects.some(s => /fiction/i.test(s))) return 'fiction';
  if (/nonfiction|non-fiction|journalism|documentary|reportage/.test(text)) return 'nonfiction';
  if (subjects.some(s => /fiction/i.test(s))) return 'fiction';
  if (subjects.some(s => /history/i.test(s))) return 'history';
  return 'nonfiction';
}
