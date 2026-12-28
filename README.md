# Can You Fish?

A terrible fishing holiday in VR, for up to 3 people. Runs in the Quest browser, on a computer, or as an installed Quest app.

## Play it
1. In this repo: Settings, Pages, "Deploy from a branch", pick `main` and `/ (root)`, Save. Wait a minute or two.
2. Open https://larp2201.github.io/Can-You-Fish/ in the Quest browser and press PLAY IN VR.

## The Quest app (APK)
**[CanYouFish.apk](CanYouFish.apk)**: install this one. It adds Can You Fish? to your apps and opens the game in the Quest browser; press PLAY IN VR. Its source is in `android`. Install with SideQuest or `adb install`, with developer mode on.

**CanYouFish-straight-to-VR.apk**: skips the browser window, but only works once a public repo called `Larp2201.github.io` holds the contents of `for-user-site` (keep the folder names and `.nojekyll`) with Pages on.

Both load the website above, so they need internet, and game updates need no new APK. Keep the signing key private and never upload it.

## Run it on a computer
`npm start`, then open http://localhost:8080. `npm test` checks the rules.

Models: made in Blender by the scripts in `tools/blender`. Sounds: CC0, listed in `audio/CREDITS.md`. Uses three.js and PeerJS (MIT).
