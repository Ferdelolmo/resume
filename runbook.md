Moving Pizza Shop: the full runbook
Every command explained line by line — what it does, why it's there, and how to tell it worked. Written so you can follow it without already knowing git, Vite, or CORS.
what to run why this step existswatch out for
Teach the app its new address
Let the backend trust the new address
Check Grafana isn't blocking the new address
Make the main website's deploy script "pizza-safe"
Actually publish the app
Prove it worked
Tidy up the old address
1
Teach the app its new address
The app currently expects to live at /pizzashop-front/. It needs to expect /pizza-shop/ instead — otherwise every image, script and stylesheet will try to load from the wrong folder and the page will look broken.
Why this matters
When Vite (the tool that builds this app) bundles everything into files, it has to write the address of every file inside the HTML — things like <script src="/pizza-shop/assets/index.js">. That address is called the
base path
, and it's set once, in one config file. If it doesn't match where the app actually ends up living on the internet, the browser asks for files at the wrong URL and gets 404 errors — the page loads but looks unstyled or blank.
Open pizzashop-front/vite.config.js and change one line:
export default defineConfig({ - base: '/pizzashop-front/', + base: '/pizza-shop/', plugins: [react()], ... });
Now build it, with the same settings the deploy pipeline used before:
cd pizzashop-front
VITE_API_BASE_URL=https://pizza-backend-frutas-felipe.vercel.app/api \
VITE_FARO_URL=<your Faro collector URL> \
npm run build
cd pizzashop-front
Move your terminal into the app's folder — every command after this runs relative to it.
VITE_API_BASE_URL=...
Tells the app which backend to talk to. Setting it right before the build command (not saved anywhere) means it only applies to this one build — same trick the old CI pipeline used.
VITE_FARO_URL=...
The address of your Grafana Faro collector, for sending performance/error data (RUM). Leave this exactly as it was before — only the frontend's own address is changing, not where it reports to.
npm run build
Runs Vite. It reads your source code, bundles it, and writes the finished, ready-to-serve files into a new dist/ folder.
Watch out for
After the build finishes, open pizzashop-front/dist/index.html in a text editor. Every src="..." and href="..." should now start with /pizza-shop/. If you still see /pizzashop-front/ anywhere, the config edit didn't save, or you built from the wrong folder.
2
Let the backend trust the new address
The backend (on Vercel) currently only accepts requests coming from the old address. It needs to also accept the new one, or every "load the menu" / "place an order" call will be silently rejected by the browser.
Why this matters
Browsers enforce a rule called
CORS
(Cross-Origin Resource Sharing): a webpage can only call an API on a different domain if that API explicitly says "requests from this address are allowed." Your backend currently allow-lists https://ferdelolmo.github.io. Once the frontend moves to https://fernandodelolmo.com, that's a different address as far as the browser is concerned — so unless the backend's allow-list is updated, it will block the request and you'll see a red CORS error in the browser console, even though the page itself loaded fine.
This is a config change in the pizza-backend project on Vercel (not this repo). Find wherever it lists allowed origins — usually either:
an environment variable such as ALLOWED_ORIGINS in the Vercel project's Settings → Environment Variables, or
a hardcoded list inside the backend's own source code (a CORS middleware setup).
Add:
https://fernandodelolmo.com
If it's an environment variable, just save it — no redeploy usually needed for env vars on Vercel, though it's worth triggering one to be safe. If it's hardcoded in source, you'll need to edit that file, commit, and let Vercel redeploy automatically.
Watch out for
Do this before Step 5 (going live). If you flip the frontend over first, real visitors will hit the CORS wall and see a broken app in the window between the two changes.
3
Check Grafana isn't blocking the new address
A quick check, not necessarily a change.
Why this matters
Frontend Observability (Faro/RUM) can optionally be configured to only accept data from specific origins, same idea as CORS above but for your telemetry instead of your API.
In the fernandoeu Grafana instance, open the Frontend Observability app's settings and look for an "allowed origins" list.
If you find one
Add https://fernandodelolmo.com to it.
If there isn't one
Nothing to do — it's accepting data from anywhere already.

4
Make the main website's deploy script "pizza-safe"
This is the step that protects your isolation goal. Skip it, and the very next time you redeploy your main website, it will silently delete the pizza app.
Why this matters
Your main website (resume repo) publishes itself by running deploy.sh, which does this, in order: delete the whole docs/ folder → rebuild the site → copy the fresh build back into docs/. The pizza app is going to live at docs/pizza-shop/ — inside that same folder. "Delete the whole folder" doesn't know or care that pizza-shop is a separate app; it deletes everything, pizza app included. We need to teach the script to set the pizza app aside before it deletes anything, and put it back afterwards. We also need to protect the CNAME file the same way — it's the file that tells GitHub "this site should answer to fernandodelolmo.com," and it gets deleted by the same step.
Open resume/deploy.sh. Find this part:
echo "📂 Preparing docs directory..." cp dist/index.html dist/404.html + PIZZA_BACKUP=$(mktemp -d) + if [ -d docs/pizza-shop ]; then cp -r docs/pizza-shop "$PIZZA_BACKUP/"; fi + PIZZA_CNAME_BACKUP=$(cat docs/CNAME 2>/dev/null || echo "fernandodelolmo.com") rm -rf docs cp -r dist docs + echo "$PIZZA_CNAME_BACKUP" > docs/CNAME + if [ -d "PIZZABACKUP/pizza-shop"];thencp-r"PIZZA_BACKUP/pizza-shop" docs/pizza-shop; fi + rm -rf "$PIZZA_BACKUP"
PIZZA_BACKUP=$(mktemp -d)
Creates a brand-new, empty temporary folder somewhere safe on disk, and remembers its path in a variable. This is a safe holding spot — like putting a box aside before you clean out a room.
if [ -d docs/pizza-shop ]; then cp -r ... fi
"If the pizza-shop folder currently exists, copy it into that holding spot first." The if guard means this doesn't fail the very first time, before pizza-shop exists yet.
PIZZA_CNAME_BACKUP=$(cat docs/CNAME ...)
Reads the current CNAME file's contents into a variable before it gets deleted. The || echo "fernandodelolmo.com" part means "if that file doesn't exist for some reason, just use this value instead" — a safety net.
rm -rf docs / cp -r dist docs
These two lines already existed — delete the old published folder, replace it with the freshly built site. Unchanged, just now sandwiched between backup and restore.
echo "$PIZZA_CNAME_BACKUP" > docs/CNAME
Writes the CNAME content back into the new docs folder, since the rebuild wiped it.
if [ -d "$PIZZA_BACKUP/pizza-shop" ]; then cp -r ... fi
Puts the pizza app back exactly where it was, inside the freshly rebuilt docs folder.
rm -rf "$PIZZA_BACKUP"
Cleans up the temporary holding folder — it's done its job.
Save that, then commit it on its own (this is a script change, not a deploy):
cd resume
git add deploy.sh
git commit -m "deploy.sh: preserve docs/pizza-shop and CNAME across redeploys"
git push
git add deploy.sh
Tells git "include this file's changes in the next commit."
git commit -m "..."
Saves a snapshot of that change, labeled with a message explaining what and why — future-you (or anyone else) can read this later.
git push
Uploads that saved snapshot to GitHub, so it's not just sitting on your laptop.
5
Actually publish the app
Copy the built pizza app into the main site's repo, in its own corner, and push it live.
Why this matters
GitHub Pages can only serve one published folder per custom domain, and that folder already belongs to the resume repo. So the pizza app doesn't get its own separate "site" — instead, its finished, already-built files get placed as a subfolder inside the main site's published folder. Nothing about the pizza app's source code, or the main site's source code, needs to touch the other. Only the finished output goes in.
cd resume
rm -rf docs/pizza-shop
mkdir -p docs/pizza-shop
cp -r ../pizzashop-front/dist/. docs/pizza-shop/
git add docs/pizza-shop
git commit -m "Add pizza-shop app under /pizza-shop"
git push
rm -rf docs/pizza-shop
Deletes any previous version of the pizza app inside the main site, so you start from a clean slate rather than mixing old and new files.
mkdir -p docs/pizza-shop
Creates that folder fresh. -p just means "don't complain if it already exists or if parent folders are missing."
cp -r ../pizzashop-front/dist/. docs/pizza-shop/
Copies everything inside the pizza app's dist folder (built in Step 1) into that new folder. The trailing /. matters — it means "the contents of dist," not "a folder called dist" — so the files end up directly at docs/pizza-shop/index.html, not docs/pizza-shop/dist/index.html.
git add / commit / push
Same three-step save-and-upload pattern as Step 4 — stage the new files, snapshot them with a message, upload to GitHub.
Watch out for
deploy.sh pushes to a git remote literally named main, which may not be the one connected to github.com/Ferdelolmo/resume. Before pushing, run git remote -v and push to whichever remote's URL actually points at that GitHub repo.
6
Prove it worked
GitHub Pages usually updates within a minute or two of the push. Then check these, in order:
Open https://fernandodelolmo.com/pizza-shop/ — the menu should load and look styled correctly (this proves Step 1's base path is right).
Open https://fernandodelolmo.com/ — the rest of the site should look exactly as it did before (this proves Step 4's script fix worked).
Place a test order on the pizza app. If it works, Step 2's CORS fix is correct. If the browser console shows a red CORS error, go back to Step 2.
Check Tempo (via Explore or the "Pizza Shop – Orders" dashboard) for the new trace — it should still carry the pizza attribute, confirming the backend call and trace propagation both survived the move unchanged.
7
Tidy up the old address
You decided the old URL can quietly die rather than redirect. Two small things make that clean rather than messy.
cd pizzashop-front
git rm .github/workflows/deploy.yml
git commit -m "Stop deploying to GitHub Pages; now published under fernandodelolmo.com/pizza-shop"
git push
git rm .github/workflows/deploy.yml
Removes the old automatic-deploy file. Without it, GitHub Actions stops rebuilding and republishing the old, now-abandoned site on every push.
Then, on GitHub itself: pizzashop-front → Settings → Pages → set Source to "None." This makes ferdelolmo.github.io/pizzashop-front/ stop serving entirely (404) instead of leaving a frozen, increasingly stale copy online forever.
Last thing: edit the "Pizza Shop – Orders" Grafana dashboard's markdown panel, which currently links to the old URL — point it at https://fernandodelolmo.com/pizza-shop/ instead.
Once all seven steps are checked off
The pizza app lives at its new address, the main site is untouched and safe from future pizza changes, the backend and Faro accept the new origin, and the old URL is gone cleanly instead of lingering half-broken.
Runbook for the pizza-frontend → fernandodelolmo.com/pizza-shop move. Backend (Vercel) and database (Supabase) infrastructure are unchanged — only the CORS allow-list config in Step 2 needed touching.

