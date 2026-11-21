// Authoring helper only. Usage: node scripts/hash-quiz-answer.mjs 'prompt' 'exact correct choice text'
// For the live game this script is installed under tools/ instead of scripts/.
import crypto from 'node:crypto';
const [prompt, answer] = process.argv.slice(2);
if(!prompt || !answer || process.argv.length !== 4){
  console.error('Usage: node <this-file> "exact question prompt" "exact correct choice text"');
  process.exit(2);
}
const answerSalt = crypto.randomBytes(16).toString('hex');
const answerHash = crypto.createHash('sha256')
  .update(`${answerSalt}\0${prompt}\0${answer}`, 'utf8').digest('hex');
console.log(JSON.stringify({answerSalt,answerHash},null,2));
console.error('Replace the old answerSalt/answerHash fields; do NOT add a `correct` index.');
