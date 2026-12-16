import json, asyncio, sys, edge_tts
clips = json.load(open(sys.argv[1]))
async def one(sem, name, voice, text):
    async with sem:
        for _ in range(3):
            try:
                await edge_tts.Communicate(text, voice, rate='-15%').save(f'public/audio/{name}.mp3'); return
            except Exception as e: err = e
        print('FAIL', name, err)
async def main():
    sem = asyncio.Semaphore(5)
    await asyncio.gather(*[one(sem, n, v, t) for n, (v, t) in clips.items()])
asyncio.run(main())
