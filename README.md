# Can You Fish?

A terrible fishing holiday in VR, for up to 3 people. Runs in the Quest browser, on a computer, or as an installed Quest app.

## Play it
1. In this repo: Settings, Pages, "Deploy from a branch", pick `main` and `/ (root)`, Save. Wait a minute or two.
2. Open https://larp2201.github.io/Can-You-Fish/ in the Quest browser and press PLAY IN VR.

## The Quest app (APK)
Download: [CanYouFish.apk](CanYouFish.apk), already built and signed.

The app shows the website above, so Pages has to be on first. To let it open straight into VR, make a public repo called `Larp2201.github.io`, put everything from the `for-user-site` folder in it (keep the folder names and `.nojekyll`), and turn on Pages there too. Install the APK with SideQuest or `adb install`, with developer mode on.

Keep the signing key somewhere safe and never upload it. Updates to the game need no new APK.

## Run it on a computer
`npm start`, then open http://localhost:8080. `npm test` checks the rules.

Models: made in Blender by the scripts in `tools/blender`. Sounds: CC0, listed in `audio/CREDITS.md`. Uses three.js and PeerJS (MIT).
