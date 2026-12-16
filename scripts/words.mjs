import { TOPICS } from '../src/data.js'
const out = {}
for (const t of TOPICS) t.words.forEach((w, i) => { out[`${t.id}-${i}-zh`] = ['zh-CN-XiaoyiNeural', w[0]]; out[`${t.id}-${i}-ka`] = ['ka-GE-EkaNeural', w[2]] })
out['hello'] = ['zh-CN-XiaoyiNeural', '你好！']
out['retry'] = ['ka-GE-EkaNeural', 'კიდევ სცადე']
out['great'] = ['ka-GE-EkaNeural', 'აპა, რა მაგარი ხარ!']
console.log(JSON.stringify(out))
