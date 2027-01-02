# Build the lab in /tmp/dist3 and open it on http://127.0.0.1:5211/ for the robots. Needs draft.sh first (for /tmp/models_raw).
cd "$(dirname "$0")/../../bams-anatomy-lab"; mkdir -p public/models; cp /tmp/models_raw/*.glb public/models/
npx tsc --noEmit -p . | head; npx vite build --outDir /tmp/dist3 --base=/ 2>&1 | tail -1
curl -s -o /dev/null http://127.0.0.1:5211/ || (setsid nohup npx vite preview --outDir /tmp/dist3 --base=/ --port 5211 --host 127.0.0.1 >/tmp/pv.log 2>&1 &); sleep 4
