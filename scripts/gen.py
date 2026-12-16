# Records every voice line in scripts/voices.json with the free Microsoft Georgian voice,
# then trims silence and evens out loudness with ffmpeg. Variants are saved as name, name-v1, name-v2...
import json, asyncio, subprocess, tempfile, os, sys, edge_tts
VOICE, RATE, PITCH = 'ka-GE-EkaNeural', '-6%', '+22Hz'
lines = json.load(open('scripts/voices.json'))  # add --all to re-record everything
tmp = tempfile.mkdtemp()
async def one(sem, name, text):
    if '--all' not in sys.argv and os.path.exists(f'public/audio/{name}.mp3'): return
    async with sem:
        raw = os.path.join(tmp, name + '.mp3')
        for _ in range(3):
            try:
                await edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH).save(raw); break
            except Exception as e: print('retry', name, e)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af',
            'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
            'apad=pad_dur=0.08,loudnorm=I=-15:TP=-1.5:LRA=7',
            '-ar', '44100', '-ac', '1', '-b:a', '64k', f'public/audio/{name}.mp3'], check=True)
async def main():
    sem = asyncio.Semaphore(5)
    jobs = [one(sem, k if i == 0 else f'{k}-v{i}', t) for k, v in lines.items() for i, t in enumerate(v)]
    await asyncio.gather(*jobs)
asyncio.run(main())
