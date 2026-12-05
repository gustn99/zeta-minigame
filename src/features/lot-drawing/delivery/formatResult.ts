import type { DrawingResult } from '../assignLots';
import type { ResultNarration } from '../generation/configuration';

export function formatResult(narration: ResultNarration, result: DrawingResult): string {
  const assignments = result.assignments.map(({ participant, lot }) => {
    const subject = participant.role === 'user' ? '나는' : `${participant.name}${getParticle(participant.name, '은', '는')}`;
    return `${subject} "${lot.content}"${getParticle(lot.content, '을', '를')}`;
  });

  const results = assignments.length <= 3
    ? `${assignments.join(', ')} 뽑았다.`
    : assignments.map(assignment => `${assignment} 뽑았다.`).join('\n');

  return [`@: ${narration.opening}`, results, narration.closing].join('\n\n');
}

function getParticle(text: string, consonant: string, vowel: string): string {
  const last = text.replace(/[\s\p{P}\p{S}]+$/gu, '').slice(-1);
  const syllable = last.charCodeAt(0) - 0xac00;
  if (syllable >= 0 && syllable <= 0xd7a3 - 0xac00) return syllable % 28 === 0 ? vowel : consonant;

  if (/\d/.test(last)) return '013678'.includes(last) ? consonant : vowel;

  return `${consonant}(${vowel})`;
}
